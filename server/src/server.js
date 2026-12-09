import http from 'node:http';
import { createApp } from './app.js';
import { createStore } from './store/index.js';
import { attachWebSocket } from './ws.js';

const store = await createStore();
const server = http.createServer(createApp(store));
attachWebSocket(server);

const port = Number(process.env.PORT ?? 3001);
server.listen(port, () => console.log(`API em http://localhost:${port} (STORE=${process.env.STORE ?? 'memory'})`));
