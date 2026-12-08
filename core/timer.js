// Pausable stopwatch. Counts only while running, so time spent in the
// background or on the pause screen is never added.

export class Timer {
  constructor(initialMs = 0, onTick = null) {
    this.elapsed = initialMs;
    this.startedAt = null;
    this.onTick = onTick;
    this.interval = null;
    this.lastSecond = -1;
  }

  get running() {
    return this.startedAt !== null;
  }

  get() {
    return this.elapsed + (this.startedAt !== null ? performance.now() - this.startedAt : 0);
  }

  start() {
    if (this.startedAt !== null) return;
    this.startedAt = performance.now();
    this.interval = setInterval(() => this.tick(), 250);
    this.tick(true);
  }

  pause() {
    if (this.startedAt === null) return;
    this.elapsed += performance.now() - this.startedAt;
    this.startedAt = null;
    clearInterval(this.interval);
    this.interval = null;
    this.tick(true);
  }

  reset(ms = 0) {
    const wasRunning = this.running;
    this.pause();
    this.elapsed = ms;
    this.lastSecond = -1;
    if (wasRunning) this.start();
    else this.tick(true);
  }

  tick(force = false) {
    const ms = this.get();
    const sec = Math.floor(ms / 1000);
    if (force || sec !== this.lastSecond) {
      this.lastSecond = sec;
      if (this.onTick) this.onTick(ms);
    }
  }

  destroy() {
    this.pause();
    this.onTick = null;
  }
}
