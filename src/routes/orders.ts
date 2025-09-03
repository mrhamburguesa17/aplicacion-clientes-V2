import { Router, type Request, type Response, type NextFunction } from 'express';
import { prisma } from '../db';
import { z } from 'zod';
import { bus } from '../events';
import { HttpError } from '../middlewares/error';

export const ordersRouter = Router();

const orderSchema = z.object({
  customerName: z.string().min(1).optional(),
  customerPhone: z.string().min(6).optional(),
  notes: z.string().max(500).optional(),
  items: z.array(z.object({
    productId: z.coerce.number().int().positive(),
    qty: z.coerce.number().int().positive().max(99)
  })).min(1).max(50)
});

// POST /v1/orders -> Crea pedido
ordersRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = orderSchema.parse(req.body);

    // Consolidar productos repetidos (sumar cantidades)
    const map = new Map<number, number>();
    for (const it of parsed.items) {
      map.set(it.productId, (map.get(it.productId) ?? 0) + it.qty);
    }
    const itemsConsolidados = Array.from(map, ([productId, qty]) => ({ productId, qty }));

    // Hacemos todo atómico
    const order = await prisma.$transaction(async (tx) => {
      // Traer productos activos involucrados
      const ids = itemsConsolidados.map(i => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: ids }, active: true }
      });

      if (products.length !== ids.length) {
        // Algún productId no existe o está inactivo
        throw new HttpError(400, 'Producto inválido o inactivo');
      }

      // Calcular total y armar snapshot
      let totalCents = 0;
      const itemsData = itemsConsolidados.map(i => {
        const p = products.find(pp => pp.id === i.productId)!;
        totalCents += i.qty * p.priceCents;
        return {
          productId: p.id,
          qty: i.qty,
          unitCents: p.priceCents, // snapshot del precio
          productName: p.name      // snapshot del nombre
        };
      });

      // Crear pedido con sus ítems
      return tx.order.create({
        data: {
          status: 'PENDING',
          totalCents,
          notes: parsed.notes,
          customerName: parsed.customerName,
          customerPhone: parsed.customerPhone,
          items: { create: itemsData }
        },
        include: { items: true }
      });
    });

    // Emitir evento después de crear (SSE)
    bus.emitEvent({ type: 'order_created', payload: { id: order.id } });

    res.status(201).json(order);
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'Payload inválido', details: err.errors });
    }
    next(err);
  }
});

// GET /v1/orders/:id -> Detalle
ordersRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID inválido' });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true }
    });

    if (!order) return res.status(404).json({ error: 'Pedido no encontrado' });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// PATCH /v1/orders/:id/status -> Cambiar estado
ordersRouter.patch('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID inválido' });
    }

    const schema = z.object({
      status: z.enum(['PENDING','CONFIRMED','PREPARING','READY','DELIVERED','CANCELED'])
    });
    const { status } = schema.parse(req.body);

    // No emitir ni actualizar si no cambió
    const prev = await prisma.order.findUnique({ where: { id }, select: { status: true } });
    if (!prev) return res.status(404).json({ error: 'Pedido no encontrado' });
    if (prev.status === status) return res.json({ id, status });

    const updated = await prisma.order.update({
      where: { id },
      data: { status }
    });

    // Evento SSE de cambio de estado
    bus.emitEvent({ type: 'order_status_changed', payload: { id, status } });

    res.json(updated);
  } catch (err: any) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Pedido no encontrado' });
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'Payload inválido', details: err.errors });
    }
    next(err);
  }
});

