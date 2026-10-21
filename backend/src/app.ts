import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import healthRouter from './routes/health.js';
import itemsRouter from './routes/items.js';
import warehouseRouter from './routes/warehouses.js';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/health', healthRouter);
app.use('/api/items', itemsRouter);
app.use('/api/warehouses', warehouseRouter);

// Add new routers here, e.g. app.use('/api/items', itemsRouter);

app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

export default app;