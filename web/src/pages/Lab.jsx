import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import * as Blockly from 'blockly';
import 'aframe'; // registra <a-scene>, <a-box>... (WebVR/WebXR)
import { api } from '../api.js';
import { compile, toolbox } from '../blocks.js';
import { beep, GRID, START, step } from '../robot.js';
import { useSession } from '../session.jsx';
import { useClassroom } from '../hooks/useClassroom.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Lab() {
  const { id } = useParams();
  const { name, classroom } = useSession();
  const { peers, connected, publish } = useClassroom(classroom, name);

  const divRef = useRef(null);
  const wsRef = useRef(null); // workspace Blockly
  const runId = useRef(0);
  const [robot, setRobot] = useState(START);
  const [running, setRunning] = useState(false);
  const [title, setTitle] = useState('meu programa');
  const [goal, setGoal] = useState('desenhar um quadrado');
  const [hint, setHint] = useState('');
  const [msg, setMsg] = useState('');

  // Cria o workspace do Blockly uma única vez.
  useEffect(() => {
    const ws = Blockly.inject(divRef.current, { toolbox, trashcan: true });
    wsRef.current = ws;
    return () => ws.dispose();
  }, []);

  // Se a rota é /lab/:id, carrega o programa salvo.
  useEffect(() => {
    if (!id) return;
    api.getProgram(classroom, id)
      .then((p) => {
        setTitle(p.name);
        Blockly.serialization.workspaces.load(JSON.parse(p.blocks), wsRef.current);
      })
      .catch((e) => setMsg(e.message));
  }, [id, classroom]);

  const run = async () => {
    setMsg('');
    let cmds;
    try { cmds = compile(wsRef.current); } catch (e) { return setMsg(e.message); }

    const mine = ++runId.current; // permite cancelar uma execução anterior
    setRunning(true);
    let state = START;
    setRobot(state);
    publish(state);
    for (const cmd of cmds) {
      if (runId.current !== mine) return;
      if (cmd.t === 'beep') await beep(cmd.note);
      state = step(state, cmd);
      setRobot(state);
      publish(state);
      await sleep(350);
    }
    setRunning(false);
  };

  const stop = () => { runId.current++; setRunning(false); };

  const save = async () => {
    const blocks = JSON.stringify(Blockly.serialization.workspaces.save(wsRef.current));
    try {
      await api.saveProgram(classroom, { name: title, author: name, blocks });
      setMsg('Salvo!');
    } catch (e) { setMsg(e.message); }
  };

  const askHint = async () => {
    let commands = [];
    try { commands = compile(wsRef.current); } catch { /* ignora */ }
    try { setHint((await api.hint({ goal, commands })).hint); } catch (e) { setHint(e.message); }
  };

  return (
    <section>
      <div className="toolbar">
        <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Título" />
        <button onClick={run} disabled={running}>▶ Executar</button>
        <button onClick={stop} disabled={!running}>■ Parar</button>
        <button onClick={save}>💾 Salvar</button>
        <span className={connected ? 'ok' : 'off'}>{connected ? `● turma ${classroom}` : '○ offline'}</span>
        {msg && <em>{msg}</em>}
      </div>

      <div className="lab">
        <div ref={divRef} className="blockly" />
        <a-scene embedded vr-mode-ui="enabled: true" style={{ height: 480 }}>
          <a-sky color="#dff3ff" />
          <a-plane rotation="-90 0 0" width={GRID * 2 + 1} height={GRID * 2 + 1} color="#8bc34a" />
          <a-light type="directional" position="2 6 3" intensity="0.9" />
          <a-light type="ambient" intensity="0.5" />
          <a-entity position={`${robot.x} 0.4 ${robot.z}`} rotation={`0 ${-robot.heading} 0`}>
            <a-box width="0.8" height="0.6" depth="0.8" color="#1976d2" />
            <a-cone position="0 0.45 -0.2" radius-bottom="0.2" radius-top="0" height="0.4" color="#ffeb3b" />
          </a-entity>
          {Object.values(peers).map((p) => (
            <a-box key={p.name} position={`${p.x} 0.4 ${p.z}`} rotation={`0 ${-p.heading} 0`}
              width="0.8" height="0.6" depth="0.8" color="#e53935" opacity="0.8">
              <a-text value={p.name} align="center" position="0 0.8 0" width="4" color="#333" />
            </a-box>
          ))}
          <a-entity camera look-controls wasd-controls position="0 9 8" rotation="-50 0 0" />
        </a-scene>
      </div>

      <div className="ai">
        <input value={goal} onChange={(e) => setGoal(e.target.value)} aria-label="Objetivo" />
        <button onClick={askHint}>💡 Pedir dica à IA</button>
        {hint && <p>{hint}</p>}
      </div>
    </section>
  );
}
