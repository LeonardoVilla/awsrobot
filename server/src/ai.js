// Integração com API de IA (OpenAI). Sem OPENAI_API_KEY, devolve uma dica local
// para a aplicação continuar funcionando em dev/offline.
// Trocar de provedor (Vertex AI, Bedrock...) = trocar apenas esta função.
const SYSTEM =
  'Você é um tutor de robótica educacional para iniciantes. ' +
  'Dê UMA dica curta (máx. 3 frases) em português, sem entregar a solução completa.';

export async function getHint({ goal, commands }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      source: 'local',
      hint: commands?.length
        ? `Seu programa tem ${commands.length} comando(s). Tente usar o bloco "repetir" para evitar repetição.`
        : 'Comece arrastando um bloco "andar" para a área de trabalho e clique em Executar.',
    };
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
      max_tokens: 200,
      messages: [
        { role: 'system', content: SYSTEM },
        {
          role: 'user',
          content: `Objetivo: ${goal || 'explorar o robô'}\nComandos executados: ${JSON.stringify(commands ?? [])}`,
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Provedor de IA respondeu ${res.status}`);
  const json = await res.json();
  return { source: 'openai', hint: json.choices?.[0]?.message?.content?.trim() ?? '' };
}
