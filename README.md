# RoboLearn

Plataforma educacional simples: o aluno programa um robô virtual com blocos, vê o resultado em 3D, ouve notas musicais e compartilha a arena em tempo real com a turma.

## Funcionalidades pedagógicas

- **Trilha de 6 missões** (`server/src/missions.js`): sequência → planejamento → repetição → condicionais, cada uma com objetivo, obstáculos e limite de blocos.
- **Código ao vivo**: os blocos viram JavaScript legível ao lado do editor (ponte blocos → texto).
- **Execução passo a passo**: o bloco em execução é destacado; velocidade ajustável.
- **Sensores e decisões**: `caminho livre?`, `chegou ao objetivo?`, `repetir até`, `se/senão`; o simulador (`web/src/sim.js`) reage ao mundo.
- **Painel da turma** (`/turma`): progresso por aluno e missão salvo no NoSQL.
- Limitação conhecida: a conclusão da missão é validada no navegador (o servidor confere só missão e limite de blocos). Para avaliação oficial, rode o simulador também no servidor.

## Requisitos → onde estão no projeto

| Requisito | Onde |
|---|---|
| Node.js REST | `server/src/app.js` |
| Node.js WebSocket | `server/src/ws.js`, `web/src/hooks/useClassroom.js` |
| React (hooks, rotas, estado) | `web/src/` (`react-router-dom`, Context em `session.jsx`, hooks customizados) |
| HTML5/CSS3/ES6+ | `web/`, módulos ES, async/await |
| Git + pull requests | `.github/workflows/ci.yml`, `.github/pull_request_template.md` |
| AWS | `infra/template.yaml` (DynamoDB, S3, IAM), `Dockerfile` |
| NoSQL / Cassandra | `server/src/store/` (`dynamo.js`, `cassandra.js`, `memory.js`) |
| Blockly | `web/src/blocks.js` |
| A-Frame / WebVR | `web/src/pages/Lab.jsx` |
| Tone.js | `web/src/robot.js` |
| OpenStreetMap / MapLibre | `web/src/pages/MapPage.jsx` |
| API de IA | `server/src/ai.js` (OpenAI; fallback local sem chave) |

## Rodar com Docker (recomendado para avaliação)

```bash
docker compose up --build        # abre http://localhost:8080 (banco em memória)
STORE=cassandra docker compose --profile cassandra up --build   # com Apache Cassandra
OPENAI_API_KEY=sk-... docker compose up --build                 # com IA real (opcional)
```

## Rodar localmente

```bash
npm install
npm run dev:server   # API em :3001 (STORE=memory)
npm run dev:web      # app em :5173
npm test
```

Variáveis do servidor: `STORE=memory|dynamo|cassandra`, `OPENAI_API_KEY`, `OPENAI_MODEL`,
`DYNAMO_TABLE`, `AWS_REGION`, `CASSANDRA_HOSTS`. Cassandra local: `docker compose up -d cassandra`.

## AWS (custo mínimo)

1. `aws cloudformation deploy --template-file infra/template.yaml --stack-name robolearn --capabilities CAPABILITY_IAM`
2. Rode a API (`Dockerfile`) numa EC2 t3.micro com `STORE=dynamo` e o role com a política criada.
3. `npm run build` e envie `web/dist` ao bucket S3 (com CloudFront na frente).

O template não foi implantado nem testado numa conta real. Revise antes de usar.
