import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, runProgram } from '../src/sim.js';

const mission = (over) => ({
  id: 't', start: { x: 0, z: 0, heading: 0 }, goal: { x: 0, z: -3 }, obstacles: [], maxBlocks: null, ...over,
});

test('anda para frente e cumpre a missão', () => {
  const m = mission();
  const res = runProgram('robot.forward(); robot.forward(); robot.forward();', m);
  assert.equal(res.frames.length, 3);
  assert.deepEqual(res.final, { x: 0, z: -3, heading: 0 });
  assert.equal(evaluate(res, m, 1).ok, true);
});

test('virar à direita muda o eixo de movimento', () => {
  const res = runProgram('robot.right(); robot.forward();');
  assert.deepEqual(res.final, { x: 1, z: 0, heading: 90 });
});

test('obstáculo e parede geram "bump" e reprovam', () => {
  const m = mission({ obstacles: [{ x: 0, z: -1 }] });
  const res = runProgram('robot.forward();', m);
  assert.equal(res.bumps, 1);
  assert.deepEqual(res.final, { x: 0, z: 0, heading: 0 });
  assert.equal(evaluate(res, m, 1).ok, false);

  const wall = runProgram('for (let i = 0; i < 6; i++) robot.forward();');
  assert.equal(wall.final.z, -5);
  assert.equal(wall.bumps, 1);
});

test('limite de blocos é verificado', () => {
  const m = mission({ maxBlocks: 2 });
  const res = runProgram('robot.forward(); robot.forward(); robot.forward();', m);
  assert.match(evaluate(res, m, 3).message, /no máximo 2 blocos/);
});

test('sensores: repetir até chegar, andando enquanto o caminho está livre', () => {
  const m = mission({ start: { x: -5, z: 5, heading: 0 }, goal: { x: 5, z: -5 } });
  const code = 'while (!robot.atGoal()) { if (robot.pathClear()) robot.forward(); else robot.right(); }';
  const res = runProgram(code, m);
  assert.equal(res.reachedGoal, true);
  assert.equal(res.bumps, 0);
  assert.equal(evaluate(res, m, 6).ok, true);
});

test('proteções: laço infinito e programa longo viram erro', () => {
  const inf = runProgram('while (true) { if (--loopGuard < 0) throw new Error("Laço infinito"); }');
  assert.match(inf.error, /Laço infinito/);
  const long = runProgram('for (let i = 0; i < 1000; i++) robot.beep("C4");');
  assert.match(long.error, /muito longo/);
});
