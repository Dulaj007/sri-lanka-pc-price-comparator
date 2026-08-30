import type { StorePages } from "./storeApi";

export interface Shop {
  host: string;
  name: string;
  /** Search page of the shop, for visitors who want to look themselves. */
  searchUrl: (query: string) => string;
  /** The shop does not allow automated searches, so it is only linked. */
  linkOnly?: boolean;
  /** The product API may be used by other websites, so the browser of the visitor asks it directly. */
  openStore?: StorePages;
}

const encode = encodeURIComponent;

export const shops: Shop[] = [
  { host: "pcbuilders.lk", name: "PC Builders", searchUrl: (q) => `https://pcbuilders.lk/?s=${encode(q)}&post_type=product`, openStore: { pages: 3 } },
  { host: "techzone.lk", name: "TechZone", searchUrl: (q) => `https://techzone.lk/?s=${encode(q)}&post_type=product` },
  { host: "gamestreet.lk", name: "Game Street", searchUrl: (q) => `https://gamestreet.lk/search.php?searchText=${encode(q)}` },
  { host: "mdcomputers.lk", name: "MD Computers", searchUrl: (q) => `https://mdcomputers.lk/?s=${encode(q)}&post_type=product` },
  { host: "nanotek.lk", name: "Nanotek", searchUrl: (q) => `https://www.nanotek.lk/search?q=${encode(q)}` },
  { host: "barclays.lk", name: "Barclays", searchUrl: () => "https://www.barclays.lk/" },
  { host: "chamacomputers.lk", name: "Chama Computers", searchUrl: (q) => `https://www.chamacomputers.lk/search?query=${encode(q)}`, linkOnly: true },
];

export const searchedShops = shops.filter((shop) => !shop.linkOnly);
export const shopName = (host: string) => shops.find((shop) => shop.host === host)?.name ?? host;
