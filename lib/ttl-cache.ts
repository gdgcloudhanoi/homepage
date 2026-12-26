/**
 * A small cache in memory for proxy.ts, where "use cache" has no effect. Callers that ask for the
 * same key at once share one lookup, a failed lookup is not kept, and the oldest entry makes room.
 */
export class TtlCache<T> {
  private readonly entries = new Map<string, { value: Promise<T>; until: number }>();

  constructor(
    private readonly ttl: number,
    private readonly max: number,
  ) {}

  get(key: string, load: () => Promise<T>): Promise<T> {
    const cached = this.entries.get(key);
    if (cached && Date.now() < cached.until) return cached.value;
    const value = load();
    const entry = { value, until: Date.now() + this.ttl };
    // Deleted first, so that the new entry is the youngest.
    this.entries.delete(key);
    this.entries.set(key, entry);
    if (this.entries.size > this.max) this.entries.delete(this.entries.keys().next().value!);
    value.catch(() => {
      if (this.entries.get(key) === entry) this.entries.delete(key);
    });
    return value;
  }
}
