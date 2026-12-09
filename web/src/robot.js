import * as Tone from 'tone';

export const GRID = 5; // arena de -5..5

export const START = { x: 0, z: 0, heading: 0 }; // heading 0 = olhando para -z

// Função pura: aplica um comando ao estado (fácil de testar).
export function step(state, cmd) {
  if (cmd.t === 'left') return { ...state, heading: (state.heading + 270) % 360 };
  if (cmd.t === 'right') return { ...state, heading: (state.heading + 90) % 360 };
  if (cmd.t === 'forward') {
    const r = (state.heading * Math.PI) / 180;
    const clamp = (v) => Math.max(-GRID, Math.min(GRID, v));
    return { ...state, x: clamp(Math.round(state.x + Math.sin(r))), z: clamp(Math.round(state.z - Math.cos(r))) };
  }
  return state;
}

let synth;
export async function beep(note) {
  await Tone.start(); // exige gesto do usuário (clique em Executar)
  synth ??= new Tone.Synth().toDestination();
  synth.triggerAttackRelease(note, '8n');
}
