import { Router, type Request, type Response } from 'express';
import { bus } from '../events';

export const streamRouter = Router();

function sseWrite(res: Response, data: unknown) {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

streamRouter.get('/orders', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25_000);

  sseWrite(res, { type: 'hello', ts: Date.now() });

  const listener = (event: unknown) => sseWrite(res, event);
  bus.on('event', listener);

  req.on('close', () => {
    clearInterval(heartbeat);
    bus.off('event', listener);
    res.end();
  });
});

