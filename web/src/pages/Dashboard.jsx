import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useSession } from '../session.jsx';

// Painel da turma: quem concluiu qual missão (e com quantos blocos).
export default function Dashboard() {
  const { classroom } = useSession();
  const [missions, setMissions] = useState([]);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setProgress(null);
    Promise.all([api.missions(), api.listProgress(classroom)])
      .then(([m, p]) => { setMissions(m); setProgress(p); })
      .catch((e) => setError(e.message));
  }, [classroom]);

  if (error) return <p className="error">{error}</p>;
  if (!progress) return <p>Carregando…</p>;

  const students = [...new Set(progress.map((p) => p.student))].sort();
  const cell = (s, m) => progress.find((p) => p.student === s && p.mission_id === m);

  return (
    <section>
      <h2>Painel da turma “{classroom}”</h2>
      {students.length === 0 ? (
        <p>Ninguém concluiu uma missão ainda. Vá ao Laboratório!</p>
      ) : (
        <table className="grid">
          <thead>
            <tr><th>Aluno</th>{missions.map((m) => <th key={m.id} title={m.concept}>{m.id.toUpperCase()}</th>)}<th>Total</th></tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s}>
                <td>{s}</td>
                {missions.map((m) => {
                  const c = cell(s, m.id);
                  return <td key={m.id}>{c ? `✓ ${c.blocks}🧱` : '—'}</td>;
                })}
                <td><strong>{progress.filter((p) => p.student === s).length}/{missions.length}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
