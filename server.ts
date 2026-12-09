import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './server/config/db';
import { seedDatabaseIfEmpty } from './server/config/seed';
import authRoutes from './server/routes/auth';
import productRoutes from './server/routes/products';
import orderRoutes from './server/routes/orders';
import needRoutes from './server/routes/needs';
import swapRoutes from './server/routes/swaps';
import reviewRoutes from './server/routes/reviews';
import pickupRoutes from './server/routes/pickups';

dotenv.config();

async function startServer() {
  await connectDatabase();
  await seedDatabaseIfEmpty();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'gla-market-api' });
  });

  // REST API routes
  app.use('/api', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/needs', needRoutes);
  app.use('/api/swaps', swapRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/pickups', pickupRoutes);

  // Explicit 404 for unknown API routes
  app.use('/api/{*splat}', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Error handler
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[server error]', err?.message || err);
    res.status(err?.status || 500).json({
      error: err?.message || 'Unexpected server error.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] GLA Market listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
