import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env, getServiceStatus } from './config/env.js';
import { connectDatabase, isDatabaseConnected } from './config/db.js';
import voiceRoutes from './routes/voiceRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RUNTIME_PORT_FILE = path.resolve(__dirname, '../../.dev-server-port');

const PRODUCTION_FRONTEND_ORIGIN = 'https://hidden-cake-0919.anubhavcn707.workers.dev';

function normalizeOrigin(origin) {
  return String(origin || '').trim().replace(/\/+$/, '');
}

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const configuredOrigins = env.clientOrigin
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  const allowedOrigins = new Set([PRODUCTION_FRONTEND_ORIGIN, ...configuredOrigins]);

  const corsOptions = {
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const cleanOrigin = normalizeOrigin(origin);
      if (allowedOrigins.has(cleanOrigin) || /^https?:\/\/localhost:\d+$/.test(cleanOrigin)) {
        return cb(null, true);
      }
      const err = new Error(`Origin ${origin} is not allowed by CORS`);
      err.statusCode = 403;
      err.errorCode = 'CORS_FORBIDDEN';
      return cb(err);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      service: 'KrishiMitra AI Backend',
      ...getServiceStatus(),
      databaseConnected: isDatabaseConnected(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/voice', voiceRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  // Centralized error handler
  app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const errorCode = err.errorCode || 'INTERNAL_SERVER_ERROR';
    console.error(`[API Error] ${statusCode} ${errorCode}:`, err.message);

    res.status(statusCode).json({
      ok: false,
      errorCode,
      message: err.message || 'An unexpected server error occurred.',
      details: err.details || undefined,
    });
  });

  return app;
}

const isMainModule =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

function listenWithFallback(app, preferredPort) {
  const tryListen = (port, fallbackAttempted = false) => {
    const server = app.listen(port, () => {
      const actualPort = server.address()?.port || port;
      try {
        fs.writeFileSync(RUNTIME_PORT_FILE, String(actualPort), 'utf8');
      } catch {
        // ignore runtime port file write issues
      }
      console.log(`[KrishiMitra Server] Listening on http://localhost:${actualPort}`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE' && !fallbackAttempted) {
        const nextPort = port === 5050 ? 0 : 5050;
        console.warn(`[KrishiMitra Server] Port ${port} is already in use. Trying port ${nextPort || 'auto'}...`);
        tryListen(nextPort, true);
      } else {
        throw err;
      }
    });
  };

  tryListen(preferredPort);
}

if (isMainModule) {
  const app = createApp();
  connectDatabase().finally(() => {
    listenWithFallback(app, env.port);
  });
}
