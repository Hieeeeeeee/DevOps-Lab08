const express = require('express');
const { hostname } = require('node:os');
const { createClient } = require('redis');
const { version } = require('./package.json');

function createApp(redis) {
  const app = express();
  app.disable('x-powered-by');

  app.get('/', async (_request, response) => {
    try {
      const visits = redis ? await redis.incr('devops-lab08:visits') : null;
      response.json({
        message: 'DevOps Lab 08 · Triển khai liên tục',
        version,
        environment: process.env.NODE_ENV || 'development',
        host: hostname(),
        visits,
      });
    } catch {
      response.status(503).json({ status: 'UNAVAILABLE' });
    }
  });

  app.get('/health', (_request, response) => {
    const ready = !redis || redis.isReady;
    response.status(ready ? 200 : 503).json({ status: ready ? 'OK' : 'UNAVAILABLE' });
  });

  return app;
}

async function start() {
  const redis = process.env.REDIS_URL
    ? createClient({ url: process.env.REDIS_URL, socket: { reconnectStrategy: false } })
    : undefined;

  if (redis) {
    redis.on('error', () => console.error('Kết nối Redis gặp lỗi'));
    await redis.connect();
  }

  const port = Number(process.env.PORT || 3000);
  const server = createApp(redis).listen(port, '0.0.0.0', () => {
    console.log(`Ứng dụng lắng nghe ở cổng ${port}`);
  });

  process.once('SIGTERM', () => server.close(async () => {
    if (redis?.isOpen) await redis.disconnect();
  }));
}

if (require.main === module) {
  start().catch(() => {
    console.error('Không thể khởi động ứng dụng');
    process.exitCode = 1;
  });
}

module.exports = { createApp };
