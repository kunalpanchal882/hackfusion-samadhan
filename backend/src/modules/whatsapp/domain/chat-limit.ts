/** Counts messages per chat in a moving window. `now` comes from the caller. */
export class ChatLimit {
  private readonly times = new Map<string, number[]>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  /** 'notify' for the first message over the limit, so the person hears it once. */
  check(chatId: string, now: number): 'ok' | 'notify' | 'ignore' {
    const recent = (this.times.get(chatId) ?? []).filter(
      (time) => time > now - this.windowMs,
    );
    if (recent.length > this.max) return 'ignore';
    recent.push(now);
    this.times.set(chatId, recent);
    if (this.times.size > 5_000) this.forgetOld(now);
    return recent.length > this.max ? 'notify' : 'ok';
  }

  private forgetOld(now: number) {
    for (const [chatId, times] of this.times) {
      if (times.every((time) => time <= now - this.windowMs)) {
        this.times.delete(chatId);
      }
    }
  }
}
