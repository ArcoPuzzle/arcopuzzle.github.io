// Touch camera gestures from finger tracks: one finger turns, two fingers move or zoom
const ONE_FINGER_PX = 10; // one finger's travel that counts as a turn
const TWO_FINGER_PX = 16; // two fingers' shared travel, or change of gap, that counts

const middleOf = (points) => ({ x: points.reduce((sum, point) => sum + point.x, 0) / points.length, y: points.reduce((sum, point) => sum + point.y, 0) / points.length });
const gapOf = ([first, second]) => Math.hypot(first.x - second.x, first.y - second.y);

// down, move and lift take a pointer id; lift returns the gestures done with that many fingers
export function createTouchGestures() {
  const fingers = new Map();
  let from = null;
  let far = { travel: 0, gap: 0 };
  const points = () => [...fingers.values()];
  function restart() {
    const now = points();
    from = now.length > 0 ? { middle: middleOf(now), gap: now.length === 2 ? gapOf(now) : 0 } : null;
    far = { travel: 0, gap: 0 };
  }
  function done() {
    if (fingers.size === 1) return far.travel >= ONE_FINGER_PX ? ['rotate'] : [];
    if (fingers.size !== 2) return [];
    return [...(far.travel >= TWO_FINGER_PX ? ['pan'] : []), ...(far.gap >= TWO_FINGER_PX ? ['zoom'] : [])];
  }
  return {
    down(id, x, y) {
      const before = done();
      fingers.set(id, { x, y });
      restart();
      return before;
    },
    move(id, x, y) {
      if (!fingers.has(id)) return;
      fingers.set(id, { x, y });
      const now = points();
      const middle = middleOf(now);
      far.travel = Math.max(far.travel, Math.hypot(middle.x - from.middle.x, middle.y - from.middle.y));
      if (now.length === 2) far.gap = Math.max(far.gap, Math.abs(gapOf(now) - from.gap));
    },
    lift(id) {
      if (!fingers.has(id)) return [];
      const out = done();
      fingers.delete(id);
      restart();
      return out;
    },
  };
}
