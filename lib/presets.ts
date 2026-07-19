import type { Selections } from "./build";

export interface Preset {
  name: string;
  detail: string;
  selections: Selections;
}

/** Complete lists to start from. Every part can be changed afterwards. */
export const presets: Preset[] = [
  {
    name: "Office and study",
    detail: "Core i3, 8 GB, no graphics card",
    selections: { cpu: "core-i3-lga1700", motherboard: "h610", ram: "ddr4-8gb", storage: "nvme-512gb", psu: "psu-450w", case: "case-any" },
  },
  {
    name: "Full HD gaming",
    detail: "Ryzen 5, RTX 5060, 16 GB",
    selections: { cpu: "ryzen-5-am5", cooler: "cooler-air", motherboard: "b650", ram: "ddr5-16gb", gpu: "rtx-5060", storage: "nvme-1tb", psu: "psu-650w", case: "case-any" },
  },
  {
    name: "1440p gaming",
    detail: "Ryzen 7, RTX 5070, 32 GB",
    selections: { cpu: "ryzen-7-am5", cooler: "cooler-liquid-240", motherboard: "b850", ram: "ddr5-32gb", gpu: "rtx-5070", storage: "nvme-1tb", psu: "psu-750w", case: "case-any" },
  },
  {
    name: "Video and 3D work",
    detail: "Core Ultra 7, RTX 5070 Ti, 32 GB",
    selections: { cpu: "core-ultra-7-lga1851", cooler: "cooler-liquid-360", motherboard: "z890", ram: "ddr5-32gb", gpu: "rtx-5070-ti", storage: "nvme-2tb", storage2: "hdd-4tb", psu: "psu-850w", case: "case-any" },
  },
];
