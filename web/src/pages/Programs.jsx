import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useSession } from '../session.jsx';

export default function Programs() {
  const { classroom } = useSession();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setItems(null);
    api.listPrograms(classroom).then(setItems).catch((e) => setError(e.message));
  }, [classroom]);
  useEffect(load, [load]);

  const remove = async (id) => {
    await api.deleteProgram(classroom, id);
    load();
  };

  if (error) return <p className="error">{error}</p>;
  if (!items) return <p>Carregando…</p>;
  return (
    <section>
      <h2>Programas da turma “{classroom}”</h2>
      {items.length === 0 && <p>Nenhum programa salvo ainda.</p>}
      <ul className="list">
        {items.map((p) => (
          <li key={p.id}>
            <Link to={`/lab/${p.id}`}>{p.name}</Link> <small>por {p.author} · {new Date(p.created_at).toLocaleString()}</small>
            <button onClick={() => remove(p.id)}>Excluir</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
