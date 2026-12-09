// Apache Cassandra (ou Amazon Keyspaces, compatível com CQL).
// Modelagem orientada à consulta: partição por sala (classroom), cluster por id
// em ordem decrescente → "listar programas da sala" lê uma única partição.
import cassandra from 'cassandra-driver';

export async function createCassandraStore({
  hosts = (process.env.CASSANDRA_HOSTS ?? 'localhost').split(','),
  localDataCenter = process.env.CASSANDRA_DC ?? 'datacenter1',
  keyspace = process.env.CASSANDRA_KEYSPACE ?? 'robolearn',
} = {}) {
  const admin = new cassandra.Client({ contactPoints: hosts, localDataCenter });
  await admin.execute(
    `CREATE KEYSPACE IF NOT EXISTS ${keyspace}
     WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1}`,
  );
  await admin.shutdown();

  const client = new cassandra.Client({ contactPoints: hosts, localDataCenter, keyspace });
  await client.execute(
    `CREATE TABLE IF NOT EXISTS programs (
       classroom text, id text, name text, author text, blocks text, created_at timestamp,
       PRIMARY KEY ((classroom), id)
     ) WITH CLUSTERING ORDER BY (id DESC)`,
  );

  await client.execute(
    `CREATE TABLE IF NOT EXISTS progress (
       classroom text, student text, mission_id text, blocks int, completed_at timestamp,
       PRIMARY KEY ((classroom), student, mission_id)
     )`,
  );

  const q = (cql, params) => client.execute(cql, params, { prepare: true });
  const toObj = (r) => ({ ...r, created_at: r.created_at?.toISOString?.() ?? r.created_at });

  return {
    async list(classroom) {
      const rs = await q('SELECT * FROM programs WHERE classroom = ? LIMIT 100', [classroom]);
      return rs.rows.map(toObj);
    },
    async get(classroom, id) {
      const rs = await q('SELECT * FROM programs WHERE classroom = ? AND id = ?', [classroom, id]);
      return rs.first() ? toObj(rs.first()) : null;
    },
    async save(p) {
      await q(
        'INSERT INTO programs (classroom, id, name, author, blocks, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [p.classroom, p.id, p.name, p.author, p.blocks, new Date(p.created_at)],
      );
      return p;
    },
    async remove(classroom, id) {
      await q('DELETE FROM programs WHERE classroom = ? AND id = ?', [classroom, id]);
      return true;
    },
    async saveProgress(p) {
      await q(
        'INSERT INTO progress (classroom, student, mission_id, blocks, completed_at) VALUES (?, ?, ?, ?, ?)',
        [p.classroom, p.student, p.mission_id, p.blocks, new Date(p.completed_at)],
      );
      return p;
    },
    async listProgress(classroom) {
      const rs = await q('SELECT * FROM progress WHERE classroom = ?', [classroom]);
      return rs.rows.map((r) => ({ ...r, completed_at: r.completed_at?.toISOString?.() ?? r.completed_at }));
    },
  };
}
