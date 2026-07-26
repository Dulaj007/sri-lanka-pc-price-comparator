import { describe, expect, it } from "vitest";

import { route } from "@/lib/trace";

const hub = { x: 500, y: 330, width: 360, height: 196 };
const part = (x: number, y: number) => ({ x, y, width: 220, height: 148 });
const points = (path: string) => path.slice(1).split("L").map((point) => point.split(" ").map(Number));

describe("traces", () => {
  it.each([
    ["above", part(170, 85)],
    ["straight above", part(500, 85)],
    ["left", part(135, 330)],
    ["below", part(865, 575)],
    ["moved to the side", part(140, 220)],
  ])("only run straight or at 45 degrees from a part %s", (_, box) => {
    const line = points(route(box, hub, 0.6).path);
    for (let i = 1; i < line.length; i++) {
      const dx = Math.abs(line[i][0] - line[i - 1][0]);
      const dy = Math.abs(line[i][1] - line[i - 1][1]);
      expect(dx < 0.2 || dy < 0.2 || Math.abs(dx - dy) < 0.3).toBe(true);
    }
  });
  it("connect the edge of the part with the edge of the chip", () => {
    expect(route(part(170, 85), hub, 0)).toMatchObject({ start: [170, 159], end: [500, 232] });
    expect(route(part(135, 330), hub, 0)).toMatchObject({ start: [245, 330], end: [320, 330] });
    expect(route(part(865, 330), hub, 0)).toMatchObject({ start: [755, 330], end: [680, 330] });
  });
});
