import { ChevronDown, CircuitBoard, Cpu, Fan, Gpu, HardDrive, LoaderCircle, LucideIcon, MemoryStick, PcCase, Plug, Unplug } from "lucide-react";
import type { PointerEvent } from "react";

import { formatPrice } from "@/lib/format";
import { Option, PartKey, partNames } from "@/lib/parts";
import { shopName } from "@/lib/shops";
import type { Listing } from "@/lib/types";

const icons: Record<PartKey, LucideIcon> = {
  cpu: Cpu, cooler: Fan, motherboard: CircuitBoard, ram: MemoryStick, gpu: Gpu, storage: HardDrive, storage2: HardDrive, psu: Plug, case: PcCase,
};

interface Props {
  part: PartKey;
  options: Option[];
  option?: Option;
  listing?: Listing;
  offers: number;
  waiting: boolean; // Not all shops have answered yet
  active: boolean;
  onOpen: () => void;
  onChoose: (id: string | undefined) => void;
  onGrab: (event: PointerEvent<HTMLElement>) => void;
}

/** One part on the board: a chip when it is chosen, an empty footprint when it is not. */
export function Block({ part, options, option, listing, offers, waiting, active, onOpen, onChoose, onGrab }: Props) {
  const Icon = icons[part];
  const [label, detail] = option?.label.split(/ \((.+)\)$/) ?? ["Not chosen"];
  const groups = [...new Set(options.map(({ group }) => group))];

  return (
    <div
      data-part={part}
      className={`relative flex flex-col rounded-md text-print md:h-full ${option ? "chip" : "border-2 border-dashed border-print/35 bg-board/60"} ${active ? "outline-3 outline-offset-3 outline-marker" : ""}`}
    >
      <div onPointerDown={onGrab} className="flex items-center gap-2 px-3 pt-2.5 md:cursor-grab md:touch-none md:select-none md:active:cursor-grabbing">
        <Icon size={16} className="shrink-0 text-copper" aria-hidden />
        <span className="narrow truncate text-[0.8125rem] font-semibold tracking-wide text-chip-soft">{partNames[part]}</span>
        {option && (
          <button
            onClick={() => onChoose(undefined)}
            onPointerDown={(event) => event.stopPropagation()}
            className="-my-1 -mr-1.5 ml-auto grid size-8 place-items-center rounded text-chip-soft hover:bg-white/10 hover:text-white"
          >
            <Unplug size={15} aria-hidden />
            <span className="sr-only">Remove {partNames[part]}</span>
          </button>
        )}
      </div>

      {/* The select covers the text, so long names can use two lines */}
      <label className="relative mx-1.5 mt-1 flex items-center gap-1 rounded px-1.5 py-1 hover:bg-white/10 max-md:mb-1.5">
        <span className="min-w-0 flex-1">
          <span className={`block truncate leading-tight font-bold ${option ? "text-[1.0625rem] text-white" : ""}`}>{label}</span>
          <span className="narrow block h-4 truncate text-xs text-chip-soft">{detail ?? (option ? option.group : "Pick one")}</span>
        </span>
        <ChevronDown size={16} className="shrink-0 text-chip-soft" aria-hidden />
        <select
          aria-label={partNames[part]}
          value={option?.id ?? ""}
          onFocus={onOpen}
          onChange={(event) => onChoose(event.target.value || undefined)}
          className="absolute inset-0 w-full appearance-none bg-chip text-base text-white opacity-0"
        >
          <option value="">Not chosen</option>
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {options.filter((entry) => entry.group === group).map(({ id, label: name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <button
        onClick={onOpen}
        aria-pressed={active}
        className={`mt-auto flex w-full items-end justify-between gap-2 rounded-b-md px-3 pt-1 pb-2.5 text-left tabular-nums hover:bg-white/10 ${option ? "" : "max-md:hidden"}`}
      >
        {listing ? (
          <>
            <span>
              <span className="block text-[1.0625rem] leading-tight font-bold text-marker">{formatPrice(listing.price)}</span>
              <span className="narrow block text-xs text-chip-soft">{shopName(listing.shop)}</span>
            </span>
            <span className="narrow flex items-center gap-1 text-xs text-chip-soft">
              {waiting && <LoaderCircle size={12} className="animate-spin" aria-hidden />}
              {offers} {offers === 1 ? "offer" : "offers"}
            </span>
          </>
        ) : (
          <span className="narrow flex min-h-9 items-center gap-1.5 text-[0.8125rem] text-chip-soft">
            {!option && "Show the choices"}
            {option && waiting && <><LoaderCircle size={13} className="animate-spin" aria-hidden /> Asking the shops</>}
            {option && !waiting && "No shop has it now"}
          </span>
        )}
      </button>
    </div>
  );
}
