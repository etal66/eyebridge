/* Shared by the camera worker and the main-thread fallback. */
globalThis.BlinkSession = class BlinkSession {
  lastFrame = undefined;
  validTime = 0;
  blinkTimes = [];
  minuteCount = 0;
  minuteEnd = 60_000;
  coins = 0;
  total = 0;
  closedAt = undefined;
  eyesWereOpen = false;

  sample(left, right, now) {
    const tracked = Number.isFinite(left) && Number.isFinite(right);
    const gap = now - this.lastFrame;
    if (!tracked || !(gap > 0 && gap <= 250)) {
      this.closedAt = undefined;
      this.eyesWereOpen = false;
    } else {
      this.validTime += gap;
    }
    this.lastFrame = tracked ? now : undefined;
    if (this.validTime >= this.minuteEnd) {
      if (this.minuteCount >= 15 && this.minuteCount <= 20) this.coins++;
      this.minuteEnd += 60_000;
      this.minuteCount = 0;
    }

    if (tracked && left <= 0.30 && right <= 0.30) {
      if (this.closedAt !== undefined && now - this.closedAt <= 450) {
        this.total++;
        this.minuteCount++;
        this.blinkTimes.push(this.validTime);
      }
      this.closedAt = undefined;
      this.eyesWereOpen = true;
    } else if (tracked && left >= 0.55 && right >= 0.55 && this.eyesWereOpen) {
      this.closedAt = now;
      this.eyesWereOpen = false;
    }

    while (this.blinkTimes.length && this.blinkTimes[0] <= this.validTime - 60_000) this.blinkTimes.shift();
    return { tracked, seconds: Math.min(60, Math.floor(this.validTime / 1000)),
      rate: this.blinkTimes.length, coins: this.coins, total: this.total };
  }
};

