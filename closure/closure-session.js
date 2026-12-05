/* Closure timing is driven by valid camera frames in the worker or its fallback. */
globalThis.ClosureSession = class ClosureSession {
  lastFrame;
  closedAt;
  lastClosure;
  earned = 0;

  end(at) {
    if (this.closedAt === undefined) return;
    const duration = Math.max(0, at - this.closedAt);
    this.earned += Math.floor(duration / 6000);
    if (duration > 0) this.lastClosure = duration;
    this.closedAt = undefined;
  }

  sample(left, right, now) {
    const tracked = Number.isFinite(left) && Number.isFinite(right);
    if (!tracked || (this.lastFrame !== undefined && now - this.lastFrame > 250)) this.end(this.lastFrame);
    this.lastFrame = tracked ? now : undefined;
    if (tracked && (left <= 0.30 || right <= 0.30)) this.end(now);
    else if (tracked && left >= 0.55 && right >= 0.55) this.closedAt ??= now;
    const closed = this.closedAt !== undefined;
    const current = closed ? now - this.closedAt : 0;
    return {tracked, closed, current, last: this.lastClosure, coins: this.earned + Math.floor(current / 6000)};
  }
};
