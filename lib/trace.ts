/** Positions on the board in pixels. */
export interface Box {
  x: number; // Centre
  y: number;
  width: number;
  height: number;
}

type Point = [x: number, y: number];

/**
 * A copper trace between a part and the chip in the middle. Like on a real board, it only runs
 * straight or at 45 degrees. `lane` from -1 to 1 spreads the traces along the edge of the chip.
 */
export function route(part: Box, hub: Box, lane: number): { path: string; start: Point; end: Point } {
  const side = part.y < hub.y ? 1 : -1; // Leaves the part at the bottom, or at the top
  const gap = Math.abs(hub.y - part.y) - (hub.height + part.height) / 2;

  if (gap > 16) {
    const start: Point = [part.x, part.y + (side * part.height) / 2];
    const end: Point = [hub.x + lane * (hub.width / 2 - 28), hub.y - (side * hub.height) / 2];
    // Traces further out turn earlier, so they never cross each other
    const turn = start[1] + side * gap * (0.35 + 0.35 * (1 - Math.abs(lane)));
    return { path: bend(start, end, turn, false), start, end };
  }

  const direction = part.x < hub.x ? 1 : -1;
  const start: Point = [part.x + (direction * part.width) / 2, part.y];
  const end: Point = [hub.x - (direction * hub.width) / 2, hub.y];
  return { path: bend(start, end, (start[0] + end[0]) / 2, true), start, end };
}

/** Straight, 45 degrees, straight across, 45 degrees, straight. */
function bend(start: Point, end: Point, turn: number, sideways: boolean): string {
  const [along, across] = sideways ? [0, 1] : [1, 0];
  const distance = end[across] - start[across];
  const forward = Math.sign(end[along] - start[along]) || 1;
  const room = Math.min(Math.abs(turn - start[along]), Math.abs(end[along] - turn));
  const corner = Math.max(0, Math.min(18, Math.abs(distance) / 2, room));
  const step = Math.sign(distance) * corner;

  const points = [
    [start[along], start[across]],
    [turn - forward * corner, start[across]],
    [turn, start[across] + step],
    [turn, end[across] - step],
    [turn + forward * corner, end[across]],
    [end[along], end[across]],
  ].map(([a, b]) => (sideways ? [a, b] : [b, a]).map((value) => Math.round(value * 10) / 10).join(" "));
  return `M${points.join("L")}`;
}
