const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const { createApp } = require('./server');

async function withApp(redis, run) {
  const server = createApp(redis).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close(error => (error ? reject(error) : resolve()));
    });
  }
}

test('trả thông tin phiên bản và health khi chạy độc lập', async () => {
  await withApp(undefined, async baseUrl => {
    const response = await fetch(`${baseUrl}/`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.version, '1.0.0');
    assert.equal(body.visits, null);

    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'OK' });
  });
});

test('đếm lượt truy cập qua adapter Redis', async () => {
  let visits = 0;
  const adapter = {
    isReady: true,
    async incr(key) {
      assert.equal(key, 'devops-lab08:visits');
      return ++visits;
    }
  };
  await withApp(adapter, async baseUrl => {
    for (const expected of [1, 2]) {
      const response = await fetch(`${baseUrl}/`);
      assert.equal(response.status, 200);
      assert.equal((await response.json()).visits, expected);
    }
  });
});

test('trả HTTP 503 khi Redis đã cấu hình nhưng không sẵn sàng', async () => {
  const adapter = {
    isReady: false,
    async incr() {
      throw new Error('Redis unavailable');
    }
  };
  await withApp(adapter, async baseUrl => {
    for (const path of ['/', '/health']) {
      const response = await fetch(`${baseUrl}${path}`);
      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), { status: 'UNAVAILABLE' });
    }
  });
});
