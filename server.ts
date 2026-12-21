import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { registerDbRoutes } from './src/server/dbRoutes.ts';
import { initPgSchema, isPgConfigured } from './src/server/pgStore.ts';
import { isSupabaseConfigured } from './src/server/supabase.ts';
import { registerVendorAuthRoutes } from './src/server/vendorAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  const allowedOrigins = new Set<string>();
  const registerAllowedOrigins = (raw: string | undefined) => {
    if (!raw) return;
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      try {
        allowedOrigins.add(new URL(trimmed).origin);
      } catch {
        // Ignore malformed URL entries
      }
    }
  };
  registerAllowedOrigins(process.env.ALLOWED_ORIGIN);
  registerAllowedOrigins(process.env.APP_URL);

  app.use('/api', (req, res, next) => {
    const requestOrigin = req.headers.origin;
    if (requestOrigin) {
      if (allowedOrigins.has(requestOrigin)) {
        res.setHeader('Access-Control-Allow-Origin', requestOrigin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization'
        );
        if (req.method === 'OPTIONS') {
          res.status(204).end();
          return;
        }
      } else if (req.method === 'OPTIONS') {
        res.status(403).json({ error: 'Origin not allowed.' });
        return;
      }
    } else if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  registerVendorAuthRoutes(app);
  registerDbRoutes(app);

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* Vite HMR WebSocket disabled */'
          )
          .replace(
            'throw new SendBeforeConnectError("send was called before connect");',
            'return;'
          );
        res.setHeader('Content-Type', 'application/javascript');
        res.send(patched);
      } catch {
        next();
      }
    });
    app.get('/@vite-plugin-pwa/pwa-entry-point-loaded', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript');
      res.send(`function registerDevSW() {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/dev-sw.js?dev-sw', { scope: '/', type: 'module' }).catch(() => {});
  }
}
export default registerDevSW;
`);
    });
    app.use('/assets', (_req, res, next) => {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      next();
    });
    app.use('/src/assets', (_req, res, next) => {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (/\.(jpg|jpeg|png|webp|svg|woff2)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      if (!fs.existsSync(indexHtmlPath)) {
        res.status(503).send('App build is missing. Run npm run build before starting.');
        return;
      }
      res.sendFile(indexHtmlPath);
    });
  }

  let storageMode = 'local-disk';
  if (isPgConfigured()) {
    try {
      await initPgSchema();
      storageMode = 'postgresql';
    } catch (err) {
      console.error('PostgreSQL startup schema init failed (will retry on first request):', err);
      storageMode = 'postgresql-retrying';
    }
  } else if (isSupabaseConfigured()) {
    storageMode = 'supabase';
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Diamond Cupid Kitchen server listening on http://0.0.0.0:${PORT} (storage: ${storageMode})`);
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start Diamond Cupid Kitchen server:', err);
  process.exit(1);
});
