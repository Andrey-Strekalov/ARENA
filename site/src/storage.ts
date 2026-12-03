const KEY = "arena-favorites";

export class Favorites {
  get(): number[] {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === "number") : [];
    } catch {
      return [];
    }
  }

  has(id: number): boolean {
    return this.get().includes(id);
  }

  toggle(id: number): boolean {
    const current = this.get();
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    localStorage.setItem(KEY, JSON.stringify(next));
    return !current.includes(id);
  }

  count(): number {
    return this.get().length;
  }
}
