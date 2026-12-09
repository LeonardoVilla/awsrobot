// Armazenamento em memória: usado em dev e nos testes (STORE=memory).
export function createMemoryStore() {
  const data = new Map(); // key = `${classroom}#${id}`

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
  };
}
