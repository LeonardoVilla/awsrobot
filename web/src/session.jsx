import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Estado global simples: quem sou eu e em qual sala estou (persistido no localStorage).
const SessionContext = createContext(null);

function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => localStorage.getItem(key) ?? initial);
  useEffect(() => localStorage.setItem(key, value), [key, value]);
  return [value, setValue];
}

export function SessionProvider({ children }) {
  const [name, setName] = usePersistentState('rl:name', 'aluno');
  const [classroom, setClassroom] = usePersistentState('rl:classroom', 'turma-1');
  const value = useMemo(() => ({ name, setName, classroom, setClassroom }), [name, classroom]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
