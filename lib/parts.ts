import {
  readChipset, readDrive, readGraphics, readKind, readMemorySize, readMemoryType, readProcessor, readWatts, normalize,
} from "./listing";
import type { Kind, Listing, MemoryType, Socket } from "./types";

export const partKeys = ["cpu", "cooler", "motherboard", "ram", "gpu", "storage", "storage2", "psu", "case"] as const;
export type PartKey = (typeof partKeys)[number];

export const partNames: Record<PartKey, string> = {
  cpu: "Processor",
  cooler: "Cooler",
  motherboard: "Motherboard",
  ram: "Memory",
  gpu: "Graphics card",
  storage: "Main drive",
  storage2: "Second drive",
  psu: "Power supply",
  case: "Case",
};

/** Something a visitor can choose. Shops are asked for `query`, and only listings that pass `accepts` count. */
export interface Option {
  id: string;
  label: string;
  group: string;
  query: string;
  accepts: (listing: Listing) => boolean;
  socket?: Socket; // Processors and boards
  memory?: MemoryType[]; // Boards and memory
  watts?: number; // Power supply: what it has. Graphics card: what the maker recommends
}

/** What fits into a socket. */
export const sockets: Record<Socket, { name: string; memory: MemoryType[] }> = {
  am5: { name: "AMD AM5", memory: ["ddr5"] },
  am4: { name: "AMD AM4", memory: ["ddr4"] },
  lga1851: { name: "Intel LGA1851", memory: ["ddr5"] },
  lga1700: { name: "Intel LGA1700", memory: ["ddr4", "ddr5"] },
  lga1200: { name: "Intel LGA1200", memory: ["ddr4"] },
  lga1151: { name: "Intel LGA1151", memory: ["ddr4"] },
};

const processor = (socket: Socket, family: string, label: string, years: string): Option => ({
  id: `${family.replace(/ /g, "-")}-${socket}`,
  label: `${label} (${years})`,
  group: sockets[socket].name,
  query: family.replace("core i", "i"),
  socket,
  accepts: ({ kind, title }) => {
    const found = readProcessor(title);
    return kind === "cpu" && found?.family === family && found.socket === socket;
  },
});

const processors: Option[] = [
  processor("am5", "ryzen 5", "Ryzen 5", "7000 to 9000 series"),
  processor("am5", "ryzen 7", "Ryzen 7", "7000 to 9000 series"),
  processor("am5", "ryzen 9", "Ryzen 9", "7000 to 9000 series"),
  processor("am4", "athlon", "Athlon", "basic"),
  processor("am4", "ryzen 3", "Ryzen 3", "up to 5000 series"),
  processor("am4", "ryzen 5", "Ryzen 5", "up to 5000 series"),
  processor("am4", "ryzen 7", "Ryzen 7", "up to 5000 series"),
  processor("am4", "ryzen 9", "Ryzen 9", "up to 5000 series"),
  processor("lga1851", "core ultra 5", "Core Ultra 5", "200 series"),
  processor("lga1851", "core ultra 7", "Core Ultra 7", "200 series"),
  processor("lga1851", "core ultra 9", "Core Ultra 9", "200 series"),
  processor("lga1700", "core i3", "Core i3", "12th to 14th generation"),
  processor("lga1700", "core i5", "Core i5", "12th to 14th generation"),
  processor("lga1700", "core i7", "Core i7", "12th to 14th generation"),
  processor("lga1700", "core i9", "Core i9", "12th to 14th generation"),
  processor("lga1200", "core i3", "Core i3", "10th and 11th generation"),
  processor("lga1200", "core i5", "Core i5", "10th and 11th generation"),
  processor("lga1200", "core i7", "Core i7", "10th and 11th generation"),
];

const board = (socket: Socket) => (chipset: string, level: string): Option => ({
  id: chipset.toLowerCase(),
  label: `${chipset} (${level})`,
  group: sockets[socket].name,
  query: chipset.toLowerCase(),
  socket,
  memory: sockets[socket].memory,
  accepts: ({ kind, title }) => kind === "motherboard" && readChipset(title) === chipset.toLowerCase(),
});

const boards: Option[] = [
  ...[["A620", "basic"], ["B650", "mid-range"], ["B850", "mid-range, newer"], ["X670", "high-end"], ["X870", "high-end, newer"]].map(([c, l]) => board("am5")(c, l)),
  ...[["A320", "basic, older"], ["A520", "basic"], ["B450", "mid-range, older"], ["B550", "mid-range"], ["X570", "high-end"]].map(([c, l]) => board("am4")(c, l)),
  ...[["H810", "basic"], ["B860", "mid-range"], ["Z890", "high-end"]].map(([c, l]) => board("lga1851")(c, l)),
  ...[["H610", "basic"], ["B660", "mid-range, older"], ["B760", "mid-range"], ["Z690", "high-end, older"], ["Z790", "high-end"]].map(([c, l]) => board("lga1700")(c, l)),
  ...[["H410", "basic, older"], ["H510", "basic"], ["B460", "mid-range, older"], ["B560", "mid-range"], ["Z590", "high-end"]].map(([c, l]) => board("lga1200")(c, l)),
];

const memory = (type: MemoryType, size: number): Option => ({
  id: `${type}-${size}gb`,
  label: `${size} GB ${type.toUpperCase()}`,
  group: type.toUpperCase(),
  query: `${size}gb ${type}`,
  memory: [type],
  accepts: ({ kind, title }) => kind === "ram" && readMemoryType(title) === type && readMemorySize(title) === size,
});

const graphics = (group: string, ...cards: [name: string, watts: number][]): Option[] =>
  cards.map(([name, watts]) => ({
    id: name.toLowerCase().replace(/ /g, "-"),
    label: `${/^RX/.test(name) ? "Radeon" : "GeForce"} ${name}`,
    group,
    query: name.toLowerCase(),
    watts,
    accepts: ({ kind, title }) => kind === "gpu" && readGraphics(title) === name.toLowerCase(),
  }));

const driveTypes = { nvme: "NVMe SSD (fastest)", sata: "SATA SSD", hdd: "Hard disk (cheap storage)" };
const driveWords = { nvme: "ssd", sata: "ssd", hdd: "hard" };

const drive = (type: keyof typeof driveTypes, size: number, label: string): Option => ({
  id: `${type}-${label.toLowerCase().replace(" ", "")}`,
  label: `${label} ${type === "hdd" ? "hard disk" : `${type.toUpperCase().replace("NVME", "NVMe")} SSD`}`,
  group: driveTypes[type],
  query: `${label.toLowerCase().replace(" ", "")} ${driveWords[type]}`,
  accepts: ({ kind, title }) => {
    const found = readDrive(title);
    return kind === "storage" && found?.type === type && found.size === size;
  },
});

const drives: Option[] = [
  drive("nvme", 240, "256 GB"), drive("nvme", 480, "512 GB"), drive("nvme", 960, "1 TB"), drive("nvme", 1920, "2 TB"),
  drive("sata", 120, "128 GB"), drive("sata", 240, "256 GB"), drive("sata", 480, "512 GB"), drive("sata", 960, "1 TB"),
  drive("hdd", 960, "1 TB"), drive("hdd", 1920, "2 TB"), drive("hdd", 3840, "4 TB"),
];

const caseOf = (id: string, label: string, size?: RegExp): Option => ({
  id: `case-${id}`,
  label,
  group: "Case",
  query: "casing",
  accepts: ({ kind, title }) => kind === "case" && (!size || size.test(normalize(title))),
});

const cooler = (id: string, label: string, query: string, test: (title: string) => boolean): Option => ({
  id: `cooler-${id}`,
  label,
  group: "Cooler",
  query,
  accepts: ({ kind, title }) => kind === "cooler" && test(normalize(title)),
});
const isLiquid = (title: string) => /liquid|water|\baio\b|\b(240|280|360|420)(mm)?\b/.test(title);

export const options: Record<PartKey, Option[]> = {
  cpu: processors,
  cooler: [
    cooler("air", "Air cooler", "cpu cooler", (title) => !isLiquid(title)),
    cooler("liquid-240", "Liquid cooler, 240 mm", "240 cooler", (title) => isLiquid(title) && /240/.test(title)),
    cooler("liquid-360", "Liquid cooler, 360 mm", "360 cooler", (title) => isLiquid(title) && /360/.test(title)),
  ],
  motherboard: boards,
  ram: [memory("ddr5", 8), memory("ddr5", 16), memory("ddr5", 32), memory("ddr5", 64), memory("ddr4", 8), memory("ddr4", 16), memory("ddr4", 32), memory("ddr4", 64)],
  gpu: [
    ...graphics("GeForce RTX 50", ["RTX 5050", 550], ["RTX 5060", 550], ["RTX 5060 Ti", 600], ["RTX 5070", 650], ["RTX 5070 Ti", 750], ["RTX 5080", 850], ["RTX 5090", 1000]),
    ...graphics("Radeon RX 9000", ["RX 9060 XT", 550], ["RX 9070", 650], ["RX 9070 XT", 750]),
    ...graphics("GeForce RTX 40", ["RTX 4060", 550], ["RTX 4060 Ti", 550], ["RTX 4070", 650], ["RTX 4070 Super", 650], ["RTX 4070 Ti Super", 700], ["RTX 4080 Super", 750], ["RTX 4090", 850]),
    ...graphics("Radeon RX 6000 and 7000", ["RX 6600", 500], ["RX 6700 XT", 650], ["RX 7600", 550], ["RX 7700 XT", 700], ["RX 7800 XT", 700], ["RX 7900 XTX", 800]),
    ...graphics("Older and basic", ["RTX 3050", 550], ["RTX 3060", 550], ["RTX 3060 Ti", 600], ["RTX 3070", 650], ["RTX 3080", 750], ["RTX 2060", 500], ["GTX 1660 Super", 450], ["GTX 1650", 300], ["GT 1030", 300], ["RX 580", 500]),
  ],
  storage: drives,
  storage2: drives,
  psu: [450, 550, 650, 750, 850, 1000, 1200].map((watts) => ({
    id: `psu-${watts}w`,
    label: `${watts} W`,
    group: "Power supply",
    query: `${watts}w`,
    watts,
    accepts: ({ kind, title }) => kind === "psu" && readWatts(title) === watts,
  })),
  case: [
    caseOf("any", "Any size"),
    caseOf("small", "Small (Mini-ITX or Micro-ATX)", /mini itx|\bitx\b|micro|matx|m atx|mini tower/),
    caseOf("mid", "Mid tower", /mid ?tower/),
    caseOf("full", "Full tower", /full ?tower/),
  ],
};

const kinds: Record<PartKey, Kind> = { cpu: "cpu", cooler: "cooler", motherboard: "motherboard", ram: "ram", gpu: "gpu", storage: "storage", storage2: "storage", psu: "psu", case: "case" };
export const partKind = (key: PartKey) => kinds[key];

export const findOption = (key: PartKey, id: string | undefined) => options[key].find((option) => option.id === id);
/** Ids are unique across all parts, except for the two drives, which share theirs. */
export const findById = (id: string) => Object.values(options).flat().find((option) => option.id === id);

/** Picks the listings that were really asked for, each one once. `key` is the id of a part, or "q:" and a free text. */
export function relevant(key: string, listings: Listing[]): Listing[] {
  const accepts = key.startsWith("q:") ? ({ title }: Listing) => matchesQuery(key.slice(2), title) : findById(key)?.accepts;
  const unique = new Map(listings.filter((listing) => accepts?.(listing)).map((listing) => [listing.url, listing]));
  return [...unique.values()].sort((a, b) => a.price - b.price);
}

/** What a visitor probably looks for, so laptops do not come first when somebody types "rtx 5060". */
export function expectedKind(query: string): Kind | null {
  const kind = readKind(query);
  return kind === "other" ? null : kind;
}

/** Every word has to be in the title, and a graphics card has to be exactly the one asked for. */
export function matchesQuery(query: string, title: string): boolean {
  const card = readGraphics(query);
  if (card && readGraphics(title) !== card) return false;
  const text = normalize(title);
  const compact = text.replace(/ /g, "");
  return normalize(query)
    .split(" ")
    .every((word) => text.includes(word) || compact.includes(word));
}
