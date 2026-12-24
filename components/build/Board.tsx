import { PointerEvent, ReactNode, useEffect, useRef, useState } from "react";

import { PartKey, partKeys, partNames } from "@/lib/parts";
import { Box, route } from "@/lib/trace";

const blockHeight = 148;
const hubHeight = 196;

type Spot = [x: number, y: number]; // Centre, as a share of the board
const home: Record<PartKey, Spot> = {
  cooler: [0.17, 0.13], cpu: [0.5, 0.13], motherboard: [0.83, 0.13],
  ram: [0.135, 0.495], gpu: [0.865, 0.495],
  storage: [0.135, 0.87], storage2: [0.378, 0.87], psu: [0.622, 0.87], case: [0.865, 0.87],
};
/** Where the traces arrive at the chip in the middle, from left to right. */
const lanes: Record<PartKey, number> = { cooler: -0.6, cpu: 0, motherboard: 0.6, ram: 0, gpu: 0, storage: -0.8, storage2: -0.3, psu: 0.3, case: 0.8 };

interface Props {
  plugged: (part: PartKey) => boolean;
  waiting: (part: PartKey) => boolean;
  onUnplug: (part: PartKey) => void;
  renderBlock: (part: PartKey, onGrab: (event: PointerEvent<HTMLElement>) => void) => ReactNode;
  hub: ReactNode;
}

/** The circuit board. Blocks can be moved on it, and on phones they simply form a list. */
export function Board({ plugged, waiting, onUnplug, renderBlock, hub }: Props) {
  const board = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [moved, setMoved] = useState<Partial<Record<PartKey, Spot>>>({});

  useEffect(() => {
    const element = board.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setSize({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const width = Math.min(232, size.width * 0.228);
  const spot = (part: PartKey) => moved[part] ?? home[part];
  const box = (part: PartKey): Box => ({ x: spot(part)[0] * size.width, y: spot(part)[1] * size.height, width, height: blockHeight });
  const center: Box = { x: size.width / 2, y: size.height * 0.495, width: size.width * 0.36, height: hubHeight };

  function grab(part: PartKey, event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || !window.matchMedia("(min-width: 48rem)").matches) return;
    const handle = event.currentTarget;
    const [x, y] = spot(part);
    const { clientX, clientY } = event;
    const edge = [(width / 2 + 10) / size.width, (blockHeight / 2 + 10) / size.height];
    const inside = (value: number, border: number) => Math.min(1 - border, Math.max(border, value));

    const move = (now: globalThis.PointerEvent) =>
      setMoved((old) => ({
        ...old,
        [part]: [inside(x + (now.clientX - clientX) / size.width, edge[0]), inside(y + (now.clientY - clientY) / size.height, edge[1])],
      }));
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
    };
    handle.setPointerCapture(event.pointerId);
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  }

  return (
    <div ref={board} className="board on-board relative flex flex-col gap-3 rounded-2xl px-6 py-5 md:block md:h-[660px] md:p-0">
      {/* On phones one trace connects the whole list */}
      <div aria-hidden className="absolute inset-y-8 left-[11px] w-[7px] border-x-2 border-copper md:hidden" />
      {["top-2.5 left-2.5", "top-2.5 right-2.5", "top-[67%] left-2.5", "top-[67%] right-2.5"].map((corner) => (
        <span key={corner} aria-hidden className={`screw ${corner} hidden md:block`} />
      ))}

      {size.width > 0 && (
        <svg className="absolute inset-0 hidden size-full md:block" fill="none">
          {partKeys.map((part) => {
            const { path, start, end } = route(box(part), center, lanes[part]);
            const on = plugged(part);
            return (
              <g key={part} className={`transition-opacity duration-300 ${on ? "" : "opacity-25"}`}>
                <path d={path} className="stroke-copper" strokeWidth={on ? 8 : 2} strokeLinejoin="round" />
                {on && <path d={path} className="stroke-board" strokeWidth={4} strokeLinejoin="round" />}
                {on && waiting(part) && (
                  <path d={path} className="animate-[current_0.7s_linear_infinite] stroke-marker" strokeWidth={3} strokeDasharray="8 20" strokeLinecap="round" />
                )}
                {[start, end].map(([x, y], index) => (
                  <circle key={index} cx={x} cy={y} r={7} className="fill-chip stroke-pad" strokeWidth={4} />
                ))}
                {on && (
                  <path d={path} stroke="transparent" strokeWidth={24} className="cursor-pointer" onClick={() => onUnplug(part)}>
                    <title>{`Remove ${partNames[part]}`}</title>
                  </path>
                )}
              </g>
            );
          })}
        </svg>
      )}

      {partKeys.map((part) => (
        <div
          key={part}
          style={{ "--x": `${spot(part)[0] * 100}%`, "--y": `${spot(part)[1] * 100}%`, "--h": `${blockHeight}px` } as React.CSSProperties}
          className="relative md:absolute md:top-(--y) md:left-(--x) md:h-(--h) md:w-[min(232px,22.8%)] md:-translate-1/2"
        >
          {renderBlock(part, (event) => grab(part, event))}
        </div>
      ))}

      <div style={{ height: hubHeight }} className="absolute top-[49.5%] left-1/2 hidden w-[36%] -translate-1/2 md:block">{hub}</div>

      {Object.keys(moved).length > 0 && (
        <button onClick={() => setMoved({})} className="absolute right-12 bottom-2 hidden rounded px-2 py-1 text-xs font-semibold text-print underline md:block">
          Put the parts back
        </button>
      )}
    </div>
  );
}
