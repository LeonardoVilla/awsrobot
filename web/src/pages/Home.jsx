import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <section>
      <h1>RoboLearn</h1>
      <p>Aprenda lógica de programação comandando um robô virtual com blocos — e veja o código JavaScript que você está escrevendo.</p>
      <ol>
        <li><strong>Defina seu nome e turma</strong> no topo da página.</li>
        <li>Vá ao <Link to="/lab">Laboratório</Link> e siga a trilha de 6 missões: sequência → repetição → decisões.</li>
        <li>Acompanhe o <Link to="/turma">painel da turma</Link>: o professor vê quem concluiu cada missão.</li>
      </ol>
      <ul>
        <li><Link to="/programs">Programas</Link> — seus programas salvos (DynamoDB / Cassandra).</li>
        <li><Link to="/map">Mapa</Link> — laboratórios no OpenStreetMap (MapLibre).</li>
      </ul>
      <p>Quem está na mesma turma aparece em tempo real na arena (WebSocket).</p>
    </section>
  );
}
