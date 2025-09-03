import { Router } from 'express';
import { prisma } from '../db';

export const menuRouter = Router();

menuRouter.get('/ping', (_req, res) => {
  res.json({ pong: true });
});

menuRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { position: 'asc' },
      include: {
        products: { where: { active: true }, orderBy: { name: 'asc' } }
      }
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

menuRouter.get('/products', async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      where: { active: true },
      orderBy: { name: 'asc' }
    });
    res.json(products);
  } catch (err) {
    next(err);
  }
});

