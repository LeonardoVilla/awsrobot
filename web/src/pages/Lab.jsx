import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import * as Blockly from 'blockly';
import 'aframe'; // registra <a-scene>, <a-box>... (WebVR/WebXR)
import { api } from '../api.js';
import { countBlocks, generate, toolbox } from '../blocks.js';
import { beep, unlockAudio } from '../robot.js';
import { evaluate, FREE_MODE, GRID, runProgram } from '../sim.js';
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
  const [missions, setMissions] = useState([]);
  const [missionId, setMissionId] = useState('m1');
  const mission = missions.find((m) => m.id === missionId) ?? FREE_MODE;

  const [robot, setRobot] = useState(FREE_MODE.start);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(350); // ms por passo
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const [code, setCode] = useState('');
  const [blockCount, setBlockCount] = useState(0);
  const [result, setResult] = useState(null);
  const [title, setTitle] = useState('meu programa');
  const [hint, setHint] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => { api.missions().then(setMissions).catch((e) => setMsg(e.message)); }, []);

  // Ao trocar de missão, o robô volta para a posição inicial dela.
  useEffect(() => { setRobot(mission.start); setResult(null); setHint(''); }, [mission.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cria o workspace do Blockly uma única vez e mantém código/contagem de blocos em dia.
  useEffect(() => {
    const ws = Blockly.inject(divRef.current, { toolbox, trashcan: true });
    wsRef.current = ws;
    const refresh = (e) => {
      if (e.isUiEvent) return;
      setCode(generate(ws));
      setBlockCount(countBlocks(ws));
    };
    ws.addChangeListener(refresh);
    return () => ws.dispose();
  }, []);

  // Se a rota é /lab/:id, carrega o programa salvo.
  useEffect(() => {
    if (!id) return;
    api.getProgram(classroom, id)
      .then((p) => {
        setTitle(p.name);
        Blockly.serialization.workspaces.load(JSON.parse(p.blocks), wsRef.current);
        wsRef.current.scrollCenter();
      })
      .catch((e) => setMsg(e.message));
  }, [id, classroom]);

  const run = async () => {
    const ws = wsRef.current;
    setMsg(''); setResult(null);
    unlockAudio(); // ainda dentro do gesto do clique

    // 1) simula o programa inteiro; 2) anima os quadros, destacando o bloco atual.
    const blocksUsed = countBlocks(ws);
    const res = runProgram(generate(ws, { mark: true }), mission);
    const verdict = evaluate(res, mission, blocksUsed);

    const mine = ++runId.current; // permite cancelar uma execução anterior
    setRunning(true);
    setRobot(mission.start);
    publish(mission.start);
    for (const f of res.frames) {
      if (runId.current !== mine) return;
      ws.highlightBlock(f.block);
      if (f.t === 'beep') beep(f.note);
      setRobot(f.state);
      publish(f.state);
      await sleep(speedRef.current);
    }
    if (runId.current !== mine) return;
    ws.highlightBlock(null);
    setRunning(false);
    setResult(verdict);

    if (verdict.ok && mission.goal) {
      api.saveProgress(classroom, { student: name, missionId: mission.id, blocks: blocksUsed })
        .then(() => setMsg('Progresso salvo na turma!'))
        .catch((e) => setMsg(e.message));
    }
  };

  const stop = () => {
    runId.current++;
    wsRef.current.highlightBlock(null);
    setRunning(false);
  };

  const save = async () => {
    const blocks = JSON.stringify(Blockly.serialization.workspaces.save(wsRef.current));
    try {
      await api.saveProgram(classroom, { name: title, author: name, blocks });
      setMsg('Programa salvo!');
    } catch (e) { setMsg(e.message); }
  };

  const askHint = async () => {
    const res = runProgram(generate(wsRef.current, { mark: true }), mission);
    try {
      const out = await api.hint({ goal: `${mission.title}: ${mission.description}`, commands: res.frames.map((f) => f.t) });
      setHint(out.hint);
    } catch (e) { setHint(e.message); }
  };

  return (
    <section>
      <div className="mission">
        <div className="toolbar">
          <select value={missionId} onChange={(e) => setMissionId(e.target.value)} aria-label="Missão">
            {missions.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            <option value={FREE_MODE.id}>Modo livre</option>
          </select>
          <span className="badge">{mission.concept}</span>
          {mission.maxBlocks && (
            <span className={blockCount > mission.maxBlocks ? 'badge over' : 'badge'}>
              blocos: {blockCount}/{mission.maxBlocks}
            </span>
          )}
        </div>
        <p>{mission.description}</p>
        {mission.hint && <details><summary>Preciso de uma pista</summary>{mission.hint}</details>}
      </div>

      <div className="toolbar">
        <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Título" />
        <button onClick={run} disabled={running}>▶ Executar</button>
        <button onClick={stop} disabled={!running}>■ Parar</button>
        <button onClick={save}>💾 Salvar</button>
        <label>
          velocidade
          <input type="range" min="60" max="800" step="20" value={800 - speed + 60}
            onChange={(e) => setSpeed(800 - Number(e.target.value) + 60)} />
        </label>
        <span className={connected ? 'ok' : 'off'}>{connected ? `● turma ${classroom}` : '○ offline'}</span>
        {msg && <em>{msg}</em>}
      </div>
      {result && <p className={result.ok ? 'ok result' : 'error result'}>{result.message}</p>}

      <div className="lab">
        <div ref={divRef} className="blockly" />
        <a-scene embedded vr-mode-ui="enabled: true" style={{ height: 480 }}>
          <a-sky color="#dff3ff" />
          <a-plane rotation="-90 0 0" width={GRID * 2 + 1} height={GRID * 2 + 1} color="#cfd8dc" />
          <a-light type="directional" position="2 6 3" intensity="0.9" />
          <a-light type="ambient" intensity="0.5" />
          {mission.goal && (
            <a-cylinder position={`${mission.goal.x} 0.03 ${mission.goal.z}`} radius="0.42" height="0.06" color="#00c853" />
          )}
          {mission.obstacles.map((o) => (
            <a-box key={`${o.x},${o.z}`} position={`${o.x} 0.5 ${o.z}`} width="0.9" height="1" depth="0.9" color="#616161" />
          ))}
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
          {/* rig: a inclinação fica no pai, pois o look-controls zera a rotação da própria câmera */}
          <a-entity position="0 9 8" rotation="-50 0 0">
            <a-entity camera look-controls="touchEnabled: false" />
          </a-entity>
        </a-scene>
      </div>

      <div className="below">
        <div>
          <h3>Seu código em JavaScript</h3>
          <pre className="code">{code || '// arraste blocos para ver o código aqui'}</pre>
        </div>
        <div className="ai">
          <button onClick={askHint}>💡 Pedir dica à IA</button>
          {hint && <p>{hint}</p>}
        </div>
      </div>
    </section>
  );
}
