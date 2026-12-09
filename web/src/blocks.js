import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';

// Blocos customizados do robô (Google Blockly) + geradores de código.
// O código gerado chama `robot.forward()`, `robot.pathClear()`... — legível de propósito,
// pois é exibido ao aluno como ponte entre blocos e programação em texto.
Blockly.common.defineBlocksWithJsonArray([
  {
    type: 'robot_forward',
    message0: 'andar %1 passo(s)',
    args0: [{ type: 'field_number', name: 'N', value: 1, min: 1, max: 10, precision: 1 }],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
  },
  {
    type: 'robot_turn',
    message0: 'virar para %1',
    args0: [{ type: 'field_dropdown', name: 'DIR', options: [['direita', 'right'], ['esquerda', 'left']] }],
    previousStatement: null,
    nextStatement: null,
    colour: 160,
  },
  {
    type: 'robot_beep',
    message0: 'tocar nota %1',
    args0: [{ type: 'field_dropdown', name: 'NOTE', options: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'].map((n) => [n, n]) }],
    previousStatement: null,
    nextStatement: null,
    colour: 20,
  },
  { type: 'robot_path_clear', message0: 'caminho livre?', output: 'Boolean', colour: 260 },
  { type: 'robot_at_goal', message0: 'chegou ao objetivo?', output: 'Boolean', colour: 260 },
]);

const gen = javascriptGenerator.forBlock;
gen.robot_forward = (b) => {
  const n = Number(b.getFieldValue('N')) || 1;
  return n === 1 ? 'robot.forward();\n' : `for (let passo = 0; passo < ${n}; passo++) robot.forward();\n`;
};
gen.robot_turn = (b) => `robot.${b.getFieldValue('DIR') === 'left' ? 'left' : 'right'}();\n`;
gen.robot_beep = (b) => `robot.beep(${JSON.stringify(b.getFieldValue('NOTE'))});\n`;
gen.robot_path_clear = () => ['robot.pathClear()', Order.FUNCTION_CALL];
gen.robot_at_goal = () => ['robot.atGoal()', Order.FUNCTION_CALL];

const ifElse = { kind: 'block', type: 'controls_if', extraState: { hasElse: true } };

export const toolbox = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category', name: 'Robô', colour: '210',
      contents: [{ kind: 'block', type: 'robot_forward' }, { kind: 'block', type: 'robot_turn' }, { kind: 'block', type: 'robot_beep' }],
    },
    {
      kind: 'category', name: 'Laços', colour: '120',
      contents: [
        { kind: 'block', type: 'controls_repeat_ext', inputs: { TIMES: { shadow: { type: 'math_number', fields: { NUM: 4 } } } } },
        { kind: 'block', type: 'controls_whileUntil', fields: { MODE: 'UNTIL' } },
      ],
    },
    {
      kind: 'category', name: 'Decisões', colour: '260',
      contents: [
        { kind: 'block', type: 'controls_if' }, ifElse,
        { kind: 'block', type: 'robot_path_clear' }, { kind: 'block', type: 'robot_at_goal' },
        { kind: 'block', type: 'logic_negate' },
      ],
    },
  ],
};

// Gera o JavaScript dos blocos.
//  mark = true  → injeta marcações (id do bloco, proteção de laço infinito) para a execução;
//  mark = false → código limpo para exibir ao aluno.
export function generate(workspace, { mark = false } = {}) {
  javascriptGenerator.STATEMENT_PREFIX = mark ? 'robot.mark(%1);\n' : null;
  javascriptGenerator.INFINITE_LOOP_TRAP = mark
    ? 'if (--loopGuard < 0) throw new Error("Laço infinito: o programa nunca termina");\n'
    : null;
  return javascriptGenerator.workspaceToCode(workspace);
}

export const countBlocks = (workspace) => workspace.getAllBlocks(false).filter((b) => !b.isShadow()).length;
