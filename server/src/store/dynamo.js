// Amazon DynamoDB (NoSQL gerenciado na AWS).
// Tabela: partition key `classroom` (S) + sort key `id` (S). Ver infra/template.yaml.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  DeleteCommand,
} from '@aws-sdk/lib-dynamodb';

export function createDynamoStore({
  table = process.env.DYNAMO_TABLE ?? 'robolearn-programs',
  region = process.env.AWS_REGION ?? 'us-east-1',
  endpoint = process.env.DYNAMO_ENDPOINT, // ex.: DynamoDB Local
  progressTable = process.env.DYNAMO_PROGRESS_TABLE ?? 'robolearn-progress',
} = {}) {
  const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region, endpoint }));

  return {
    async list(classroom) {
      const out = await doc.send(
        new QueryCommand({
          TableName: table,
          KeyConditionExpression: 'classroom = :c',
          ExpressionAttributeValues: { ':c': classroom },
          ScanIndexForward: false, // ids começam com timestamp → mais novos primeiro
          Limit: 100,
        }),
      );
      return out.Items ?? [];
    },
    async get(classroom, id) {
      const out = await doc.send(new GetCommand({ TableName: table, Key: { classroom, id } }));
      return out.Item ?? null;
    },
    async save(program) {
      await doc.send(new PutCommand({ TableName: table, Item: program }));
      return program;
    },
    async remove(classroom, id) {
      await doc.send(new DeleteCommand({ TableName: table, Key: { classroom, id } }));
      return true;
    },
    // Progresso: tabela separada; sort key = "aluno#missão" (um item por aluno/missão).
    async saveProgress(p) {
      await doc.send(
        new PutCommand({ TableName: progressTable, Item: { ...p, id: `${p.student}#${p.mission_id}` } }),
      );
      return p;
    },
    async listProgress(classroom) {
      const out = await doc.send(
        new QueryCommand({
          TableName: progressTable,
          KeyConditionExpression: 'classroom = :c',
          ExpressionAttributeValues: { ':c': classroom },
        }),
      );
      return out.Items ?? [];
    },
  };
}
