import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket } from 'ws';
import { createApp } from '../src/app.js';
import { createMemoryStore } from '../src/store/memory.js';
import { attachWebSocket } from '../src/ws.js';

let server, base, port;

before(async () => {
  server = http.createServer(createApp(createMemoryStore()));
  attachWebSocket(server);
  await new Promise((r) => server.listen(0, r));
  port = server.address().port;
  base = `http://localhost:${port}`;
});
after(() => server.close());

const json = (path, opts) => fetch(base + path, { headers: { 'Content-Type': 'application/json' }, ...opts });

test('CRUD de programas', async () => {
  const bad = await json('/api/programs', { method: 'POST', body: '{}' });
  assert.equal(bad.status, 400);

  const created = await json('/api/programs?classroom=t1', {
    method: 'POST',
    body: JSON.stringify({ name: 'quadrado', blocks: '{}' }),
  });
  assert.equal(created.status, 201);
  const { id } = await created.json();

  const list = await (await json('/api/programs?classroom=t1')).json();
  assert.equal(list.length, 1);
  assert.equal((await json('/api/programs?classroom=outra')).status, 200);

  assert.equal((await json(`/api/programs/${id}?classroom=t1`, { method: 'DELETE' })).status, 204);
  assert.equal((await json(`/api/programs/${id}?classroom=t1`)).status, 404);
});

test('dica de IA responde (fallback local sem chave)', async () => {
  delete process.env.OPENAI_API_KEY;
  const res = await json('/api/ai/hint', { method: 'POST', body: JSON.stringify({ commands: [] }) });
  const body = await res.json();
  assert.equal(body.source, 'local');
});

test('WebSocket repassa posição para a mesma sala', async () => {
  const open = (name) =>
    new Promise((resolve) => {
      const ws = new WebSocket(`ws://localhost:${port}/ws?classroom=sala&name=${name}`);
      ws.on('open', () => resolve(ws));
    });
  const a = await open('ana');
  const b = await open('beto');
  const received = new Promise((resolve) =>
    b.on('message', (m) => { const d = JSON.parse(m); if (d.type === 'robot') resolve(d); }),
  );
  a.send(JSON.stringify({ type: 'robot', x: 1, z: 2, heading: 90 }));
  assert.deepEqual(await received, { type: 'robot', name: 'ana', x: 1, z: 2, heading: 90 });
  a.close(); b.close();
});
