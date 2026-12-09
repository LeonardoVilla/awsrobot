import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { createMemoryStore } from '../src/store/memory.js';

let server, base;
before(async () => {
  server = http.createServer(createApp(createMemoryStore()));
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

const post = (body) =>
  fetch(`${base}/api/progress?classroom=t`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

test('lista as missões', async () => {
  const missions = await (await fetch(`${base}/api/missions`)).json();
  assert.ok(missions.length >= 6);
  assert.ok(missions.every((m) => m.id && m.start && m.title));
});

test('registra progresso e valida entrada', async () => {
  assert.equal((await post({ student: 'ana', missionId: 'nao-existe', blocks: 2 })).status, 400);
  assert.equal((await post({ student: 'ana', missionId: 'm1', blocks: 0 })).status, 400);
  // m4 limita a 3 blocos
  assert.equal((await post({ student: 'ana', missionId: 'm4', blocks: 9 })).status, 400);

  assert.equal((await post({ student: 'ana', missionId: 'm4', blocks: 2 })).status, 201);
  assert.equal((await post({ student: 'ana', missionId: 'm4', blocks: 3 })).status, 201); // upsert

  const list = await (await fetch(`${base}/api/progress?classroom=t`)).json();
  assert.equal(list.length, 1);
  assert.equal(list[0].blocks, 3);
  assert.deepEqual(await (await fetch(`${base}/api/progress?classroom=outra`)).json(), []);
});
