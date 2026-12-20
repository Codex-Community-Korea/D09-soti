export class ApiKeyManager {
  constructor({ keys = [], rpm = 6, rpd = 80, clock = Date.now } = {}) {
    this.keys = [...new Set(keys.map((key) => key.trim()).filter(Boolean))];
    this.rpm = rpm;
    this.rpd = rpd;
    this.clock = clock;
    this.cursor = 0;
    this.attempts = [];
    this.unavailable = new Set();
    this.resumeAt = 0;
  }

  take() {
    const now = this.clock();
    this.attempts = this.attempts.filter((time) => time > now - 86400000);
    if (now < this.resumeAt || this.attempts.length >= this.rpd ||
        this.attempts.filter((time) => time > now - 60000).length >= this.rpm) return null;
    for (let checked = 0; checked < this.keys.length; checked++) {
      const key = this.keys[this.cursor];
      this.cursor = (this.cursor + 1) % this.keys.length;
      if (this.unavailable.has(key)) continue;
      this.attempts.push(now);
      return key;
    }
    return null;
  }

  reject(key, status, retryAfter) {
    if (status === 401 || status === 403) this.unavailable.add(key);
    if (status === 429) {
      const now = this.clock();
      const until = retryAfter && /^\d+(?:\.\d+)?$/.test(retryAfter)
        ? now + Number(retryAfter) * 1000
        : Date.parse(retryAfter);
      this.resumeAt = Math.max(this.resumeAt, now + 60000, Number.isFinite(until) ? until : 0);
    }
  }
}
