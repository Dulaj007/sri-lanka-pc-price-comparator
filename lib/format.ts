import type { Listing } from "./types";
import { shopName } from "./shops";

/** "LKR 182,500". Cents are only shown if there are any. */
export function formatPrice(price: number): string {
  return `LKR ${price.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function formatWarranty(months: number): string {
  const [amount, unit] = months % 12 === 0 ? [months / 12, "year"] : [months, "month"];
  return `${amount} ${unit}${amount === 1 ? "" : "s"}`;
}

/** Opens in Excel and Google Sheets. */
export function toCsv(listings: Listing[]): string {
  const cell = (value: string | number) => {
    // A title that starts like a formula must stay text
    const text = typeof value === "string" && /^[=+\-@]/.test(value) ? `'${value}` : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const rows = listings.map(({ shop, title, price, inStock, warrantyMonths, url }) => [
    shopName(shop), title, price, inStock === null ? "not stated" : inStock ? "yes" : "no", warrantyMonths ?? "", url,
  ]);
  return [["Shop", "Product", "Price (LKR)", "In stock", "Warranty (months)", "Link"], ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

export function download(text: string, name: string, type: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
