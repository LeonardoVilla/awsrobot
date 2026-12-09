import { createMemoryStore } from './memory.js';

// Escolhe o banco por variável de ambiente: STORE=memory | dynamo | cassandra
export async function createStore(kind = process.env.STORE ?? 'memory') {
  switch (kind) {
    case 'dynamo':
      return (await import('./dynamo.js')).createDynamoStore();
    case 'cassandra':
      return (await import('./cassandra.js')).createCassandraStore();
    case 'memory':
      return createMemoryStore();
    default:
      throw new Error(`STORE inválido: ${kind}`);
  }
}
