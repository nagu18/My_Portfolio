// Give native scrolling room when a touch device cannot submit the 3D
// scene within its frame budget. Animation time still follows the clock.
export function createTouchFramePacer() {
  let lastTick = 0;
  let lastUpdate = 0;
  let lastScroll = -Infinity;
  let lastCost = 0;
  let pressure = 0;
  let constrained = false;

  return {
    noteScroll(now: number) { lastScroll = now; },
    shouldUpdate(now: number) {
      const gap = lastTick ? now - lastTick : 0;
      lastTick = now;
      if (now - lastScroll >= 180) {
        pressure = 0;
        constrained = false;
        return true;
      }
      const slow = (gap > 22 && gap < 200) || lastCost > 9;
      pressure = slow ? Math.min(6, pressure + 1) : Math.max(0, pressure - 0.5);
      if (pressure >= 3) constrained = true;
      return !constrained || !lastUpdate || now - lastUpdate >= 32;
    },
    updated(now: number, cost: number) {
      lastUpdate = now;
      lastCost = cost;
    },
    reset() {
      lastTick = lastUpdate = lastCost = pressure = 0;
      lastScroll = -Infinity;
      constrained = false;
    },
  };
}
