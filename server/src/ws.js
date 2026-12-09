import { WebSocketServer } from 'ws';

// Sala de aula em tempo real: cada aluno publica a posição do seu robô e todos
// da mesma sala (?classroom=xxx) recebem — o professor vê a turma inteira.
export function attachWebSocket(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });
  const rooms = new Map(); // classroom -> Set<ws>

  const broadcast = (room, msg, except) => {
    const data = JSON.stringify(msg);
    for (const c of rooms.get(room) ?? []) if (c !== except && c.readyState === 1) c.send(data);
  };

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const room = (url.searchParams.get('classroom') || 'default').slice(0, 40);
    const name = (url.searchParams.get('name') || 'anônimo').slice(0, 40);
    if (!rooms.has(room)) rooms.set(room, new Set());
    rooms.get(room).add(ws);

    broadcast(room, { type: 'join', name });

    ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw); } catch { return; }
      if (msg?.type === 'robot') {
        const { x, z, heading } = msg;
        if ([x, z, heading].every(Number.isFinite)) broadcast(room, { type: 'robot', name, x, z, heading }, ws);
      }
    });

    ws.on('close', () => {
      rooms.get(room)?.delete(ws);
      if (!rooms.get(room)?.size) rooms.delete(room);
      broadcast(room, { type: 'leave', name });
    });
  });

  return wss;
}
