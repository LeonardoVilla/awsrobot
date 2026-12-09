import * as Blockly from 'blockly';
import { javascriptGenerator } from 'blockly/javascript';

// Blocos customizados do robô (Google Blockly) + geradores de código.
// O código gerado apenas empilha comandos em `cmds`; quem anima é o simulador.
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
]);

javascriptGenerator.forBlock.robot_forward = (b) =>
  `for (let i = 0; i < ${Number(b.getFieldValue('N')) || 1}; i++) cmds.push({ t: 'forward' });\n`;
javascriptGenerator.forBlock.robot_turn = (b) =>
  `cmds.push({ t: ${JSON.stringify(b.getFieldValue('DIR'))} });\n`;
javascriptGenerator.forBlock.robot_beep = (b) =>
  `cmds.push({ t: 'beep', note: ${JSON.stringify(b.getFieldValue('NOTE'))} });\n`;

export const toolbox = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Robô',
      colour: '210',
      contents: [{ kind: 'block', type: 'robot_forward' }, { kind: 'block', type: 'robot_turn' }, { kind: 'block', type: 'robot_beep' }],
    },
    { kind: 'category', name: 'Laços', colour: '120', contents: [{ kind: 'block', type: 'controls_repeat_ext', inputs: { TIMES: { shadow: { type: 'math_number', fields: { NUM: 4 } } } } }] },
    { kind: 'category', name: 'Lógica', colour: '210', contents: [{ kind: 'block', type: 'controls_if' }] },
  ],
};

// Executa o programa dos blocos e devolve a lista de comandos (limite evita laços infinitos).
export function compile(workspace) {
  const code = javascriptGenerator.workspaceToCode(workspace);
  const cmds = [];
  const guardedPush = cmds.push.bind(cmds);
  cmds.push = (c) => {
    if (cmds.length >= 500) throw new Error('Programa muito longo (máx. 500 comandos)');
    return guardedPush(c);
  };
  // eslint-disable-next-line no-new-func
  new Function('cmds', code)(cmds);
  return cmds;
}
