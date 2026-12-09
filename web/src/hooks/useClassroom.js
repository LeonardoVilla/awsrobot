import { useCallback, useEffect, useRef, useState } from 'react';

// Conecta ao WebSocket da sala e mantém a posição dos robôs dos colegas.
export function useClassroom(classroom, name) {
  const wsRef = useRef(null);
  const [peers, setPeers] = useState({}); // name -> {x, z, heading}
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(
      `${proto}://${location.host}/ws?classroom=${encodeURIComponent(classroom)}&name=${encodeURIComponent(name)}`,
    );
    wsRef.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === 'robot') setPeers((p) => ({ ...p, [msg.name]: msg }));
      if (msg.type === 'leave')
        setPeers((p) => {
          const { [msg.name]: _gone, ...rest } = p;
          return rest;
        });
    };
    return () => ws.close();
  }, [classroom, name]);

  const publish = useCallback((state) => {
    if (wsRef.current?.readyState === 1) wsRef.current.send(JSON.stringify({ type: 'robot', ...state }));
  }, []);

  return { peers, connected, publish };
}
