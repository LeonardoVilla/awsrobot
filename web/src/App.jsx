import { lazy, Suspense } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { useSession } from './session.jsx';
import Home from './pages/Home.jsx';
import Programs from './pages/Programs.jsx';
import Dashboard from './pages/Dashboard.jsx';

// Páginas pesadas (A-Frame, MapLibre) são carregadas sob demanda.
const Lab = lazy(() => import('./pages/Lab.jsx'));
const MapPage = lazy(() => import('./pages/MapPage.jsx'));

export default function App() {
  const { name, setName, classroom, setClassroom } = useSession();
  return (
    <>
      <header className="nav">
        <strong>🤖 RoboLearn</strong>
        <NavLink to="/" end>Início</NavLink>
        <NavLink to="/lab">Laboratório</NavLink>
        <NavLink to="/programs">Programas</NavLink>
        <NavLink to="/turma">Turma</NavLink>
        <NavLink to="/map">Mapa</NavLink>
        <span className="spacer" />
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Seu nome" size={10} />
        <input value={classroom} onChange={(e) => setClassroom(e.target.value)} aria-label="Turma" size={10} />
      </header>
      <main>
        <Suspense fallback={<p>Carregando…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/lab" element={<Lab />} />
            <Route path="/lab/:id" element={<Lab />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/turma" element={<Dashboard />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="*" element={<p>Página não encontrada.</p>} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}
