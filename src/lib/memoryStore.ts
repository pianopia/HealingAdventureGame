type MemoryItem = {
  id: number;
  name: string;
  description: string;
  stage: string;
  acquiredAt: number;
};

declare global {
  // eslint-disable-next-line no-var
  var __memoryItems: MemoryItem[] | undefined;
}

const store = globalThis.__memoryItems ?? (globalThis.__memoryItems = []);

export const memoryStore = {
  list: () => [...store].sort((a, b) => b.acquiredAt - a.acquiredAt),
  insert: (entry: Omit<MemoryItem, "id">) => {
    const item: MemoryItem = {
      id: Math.floor(Date.now() + Math.random() * 1000),
      ...entry
    };
    store.unshift(item);
    return item;
  }
};
