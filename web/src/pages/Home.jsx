import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <section>
      <h1>RoboLearn</h1>
      <p>Aprenda lógica de programação comandando um robô virtual com blocos.</p>
      <ul>
        <li><Link to="/lab">Laboratório</Link> — monte blocos (Blockly), veja o robô em 3D (A-Frame) e ouça notas (Tone.js).</li>
        <li><Link to="/programs">Programas</Link> — salvos no banco NoSQL (DynamoDB / Cassandra) por turma.</li>
        <li><Link to="/map">Mapa</Link> — laboratórios no OpenStreetMap (MapLibre).</li>
      </ul>
      <p>Defina seu nome e turma no topo: quem estiver na mesma turma aparece em tempo real na arena (WebSocket).</p>
    </section>
  );
}
