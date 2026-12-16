const MEMORY_KEY = "valeria_memory";

export function getMemories(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const data = JSON.parse(
      localStorage.getItem(MEMORY_KEY) || "[]"
    );

    return Array.isArray(data)
      ? data.filter((item) => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveMemory(memory: string): void {
  const text = memory.trim();
  if (!text) return;

  const memories = getMemories();

  if (!memories.includes(text)) {
    memories.push(text);
    localStorage.setItem(
      MEMORY_KEY,
      JSON.stringify(memories)
    );
  }
}

export function getMemoryContext(): string {
  return getMemories().join("\n");
}

export function clearMemories(): void {
  localStorage.removeItem(MEMORY_KEY);
}
