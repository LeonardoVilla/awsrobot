import * as Tone from 'tone';

let synth;

// Navegadores só liberam áudio após um gesto do usuário: chame no clique de "Executar".
export const unlockAudio = () => Tone.start();

export function beep(note) {
  synth ??= new Tone.Synth().toDestination();
  synth.triggerAttackRelease(note, '8n');
}
