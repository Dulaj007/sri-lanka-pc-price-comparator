/** What a listing is, worked out from its title and the category of the shop. */
export type Kind =
  | "cpu"
  | "motherboard"
  | "ram"
  | "gpu"
  | "storage"
  | "psu"
  | "cooler"
  | "case"
  | "laptop"
  | "desktop"
  | "other";

export type Socket = "am4" | "am5" | "lga1151" | "lga1200" | "lga1700" | "lga1851";
export type MemoryType = "ddr3" | "ddr4" | "ddr5";

export interface Listing {
  shop: string; // Host name, for example "nanotek.lk"
  title: string;
  price: number; // LKR
  oldPrice?: number; // Only when the shop shows a discount
  url: string;
  inStock: boolean | null; // null: the shop does not say
  warrantyMonths?: number;
  kind: Kind;
  note?: "build-only" | "display-unit"; // Only sold with a complete PC, or was on display in the shop
}

/** Answer of one shop. A shop that fails never stops the others. */
export interface ShopResult {
  shop: string;
  ok: boolean;
  listings: Listing[];
  checkedAt: string;
  error?: string; // Written for visitors
  refused?: boolean; // The shop does not answer servers. Trying again does not help
}
