// Armazenamento em memória: usado em dev e nos testes (STORE=memory).
export function createMemoryStore() {
  const data = new Map(); // key = `${classroom}#${id}`
  const progress = new Map(); // key = `${classroom}#${student}#${mission_id}`

  return {
    async list(classroom) {
      return [...data.values()]
        .filter((p) => p.classroom === classroom)
        .sort((a, b) => b.id.localeCompare(a.id));
    },
    async get(classroom, id) {
      return data.get(`${classroom}#${id}`) ?? null;
    },
    async save(program) {
      data.set(`${program.classroom}#${program.id}`, program);
      return program;
    },
    async remove(classroom, id) {
      return data.delete(`${classroom}#${id}`);
    },
    async saveProgress(p) {
      progress.set(`${p.classroom}#${p.student}#${p.mission_id}`, p);
      return p;
    },
    async listProgress(classroom) {
      return [...progress.values()].filter((p) => p.classroom === classroom);
    },
  };
}
