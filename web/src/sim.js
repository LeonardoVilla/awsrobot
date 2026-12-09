// Simulador do robô: módulo puro (sem DOM/Blockly), por isso é testável com `node --test`.
// O código gerado pelos blocos roda aqui contra um "mundo" (obstáculos, objetivo) e
// devolve a lista de quadros (frames) que a tela anima depois.
export const GRID = 5; // arena de -5..5
export const MAX_FRAMES = 500;

export const FREE_MODE = {
  id: 'livre',
  title: 'Modo livre',
  concept: 'Exploração',
  description: 'Sem objetivo: experimente os blocos à vontade.',
  hint: '',
  start: { x: 0, z: 0, heading: 0 },
  goal: null,
  obstacles: [],
  maxBlocks: null,
};

export function runProgram(code, mission = FREE_MODE) {
  const frames = [];
  let state = { ...mission.start };
  let block = null;
  let bumps = 0;

  const blocked = (x, z) =>
    Math.abs(x) > GRID || Math.abs(z) > GRID || mission.obstacles.some((o) => o.x === x && o.z === z);
  const ahead = (s) => {
    const r = (s.heading * Math.PI) / 180;
    return { x: s.x + Math.round(Math.sin(r)), z: s.z - Math.round(Math.cos(r)) };
  };
  const push = (t, extra) => {
    if (frames.length >= MAX_FRAMES) throw new Error(`Programa muito longo (máx. ${MAX_FRAMES} passos)`);
    frames.push({ t, state: { ...state }, block, ...extra });
  };
  const atGoal = () => !!mission.goal && state.x === mission.goal.x && state.z === mission.goal.z;

  // API exposta ao código gerado pelos blocos.
  const robot = {
    mark(id) { block = id; },
    forward() {
      const n = ahead(state);
      if (blocked(n.x, n.z)) { bumps++; push('bump'); return; }
      state = { ...state, x: n.x, z: n.z };
      push('forward');
    },
    left() { state = { ...state, heading: (state.heading + 270) % 360 }; push('left'); },
    right() { state = { ...state, heading: (state.heading + 90) % 360 }; push('right'); },
    beep(note) { push('beep', { note }); },
    pathClear() { const n = ahead(state); return !blocked(n.x, n.z); },
    atGoal,
  };

  let error = null;
  try {
    // O código vem apenas do gerador do Blockly (blocos), nunca de texto digitado.
    // eslint-disable-next-line no-new-func
    new Function('robot', 'loopGuard', code)(robot, 5000);
  } catch (e) {
    error = e.message;
  }
  return { frames, final: state, bumps, error, reachedGoal: atGoal() };
}

// Decide se o aluno cumpriu a missão e devolve uma mensagem pedagógica.
export function evaluate(result, mission, blocksUsed) {
  if (result.error) return { ok: false, message: `Erro: ${result.error}` };
  if (!mission.goal) return { ok: true, message: 'Execução concluída.' };
  if (result.bumps > 0) return { ok: false, message: 'O robô bateu em um obstáculo ou na parede. Revise o caminho.' };
  if (mission.maxBlocks && blocksUsed > mission.maxBlocks)
    return { ok: false, message: `Use no máximo ${mission.maxBlocks} blocos (você usou ${blocksUsed}). Dica: laços ajudam!` };
  if (!result.reachedGoal) return { ok: false, message: 'O robô não terminou no objetivo. Tente de novo!' };
  return { ok: true, message: `🎉 Missão cumprida com ${blocksUsed} bloco(s)!` };
}
