import express from 'express';
import cors from 'cors';
import { randomUUID } from 'node:crypto';
import { getHint } from './ai.js';
import { MISSIONS } from './missions.js';

// Pontos de exemplo para o mapa (dados fictícios de demonstração).
const PLACES = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'Laboratório de Robótica (demo)' }, geometry: { type: 'Point', coordinates: [-56.0979, -15.601] } },
    { type: 'Feature', properties: { name: 'Sala Maker (demo)' }, geometry: { type: 'Point', coordinates: [-56.0897, -15.5961] } },
    { type: 'Feature', properties: { name: 'Arena de Competição (demo)' }, geometry: { type: 'Point', coordinates: [-56.105, -15.607] } },
  ],
};

const clean = (v, max) => String(v ?? '').trim().slice(0, max);
const classroomOf = (req) => clean(req.query.classroom, 40) || 'default';

export function createApp(store) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.get('/api/places', (_req, res) => res.json(PLACES));

  app.get('/api/programs', async (req, res) => res.json(await store.list(classroomOf(req))));

  app.get('/api/programs/:id', async (req, res) => {
    const p = await store.get(classroomOf(req), req.params.id);
    return p ? res.json(p) : res.status(404).json({ error: 'não encontrado' });
  });

  app.post('/api/programs', async (req, res) => {
    const name = clean(req.body?.name, 80);
    const blocks = typeof req.body?.blocks === 'string' ? req.body.blocks : '';
    if (!name || !blocks) return res.status(400).json({ error: 'name e blocks são obrigatórios' });

    const now = new Date();
    const program = {
      classroom: classroomOf(req),
      id: `${now.getTime()}-${randomUUID().slice(0, 8)}`, // prefixo temporal → ordenável
      name,
      author: clean(req.body?.author, 40) || 'anônimo',
      blocks,
      created_at: now.toISOString(),
    };
    return res.status(201).json(await store.save(program));
  });

  app.delete('/api/programs/:id', async (req, res) => {
    await store.remove(classroomOf(req), req.params.id);
    res.status(204).end();
  });

  app.get('/api/missions', (_req, res) => res.json(MISSIONS));

  app.get('/api/progress', async (req, res) => res.json(await store.listProgress(classroomOf(req))));

  // O cliente informa a missão cumprida; o servidor valida o que consegue (missão, limite de blocos).
  app.post('/api/progress', async (req, res) => {
    const student = clean(req.body?.student, 40);
    const mission = MISSIONS.find((m) => m.id === req.body?.missionId);
    const blocks = Number(req.body?.blocks);
    if (!student || !mission || !Number.isInteger(blocks) || blocks < 1 || blocks > 500)
      return res.status(400).json({ error: 'student, missionId e blocks válidos são obrigatórios' });
    if (mission.maxBlocks && blocks > mission.maxBlocks)
      return res.status(400).json({ error: 'excede o limite de blocos da missão' });

    const record = {
      classroom: classroomOf(req),
      student,
      mission_id: mission.id,
      blocks,
      completed_at: new Date().toISOString(),
    };
    return res.status(201).json(await store.saveProgress(record));
  });

  app.post('/api/ai/hint', async (req, res) => {
    try {
      res.json(await getHint({ goal: clean(req.body?.goal, 200), commands: req.body?.commands?.slice?.(0, 200) }));
    } catch (err) {
      res.status(502).json({ error: err.message });
    }
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'erro interno' });
  });

  return app;
}
