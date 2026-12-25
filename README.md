# Sri Lanka PC Price Comparator

[![CI](https://github.com/Dulaj007/sri-lanka-pc-price-comparator/actions/workflows/ci.yml/badge.svg)](https://github.com/Dulaj007/sri-lanka-pc-price-comparator/actions/workflows/ci.yml)

Plug the parts of a PC into a circuit board and see what they cost today. The site asks Sri Lankan online shops at the
same time, only offers parts that fit together, and adds everything up.

**[Open the site](https://sri-lanka-pc-price-comparator.vercel.app)** · [How it works](https://sri-lanka-pc-price-comparator.vercel.app/docs)

![A ready list is placed on the board, and prices arrive part by part](docs/images/build.webp)

## What it does

- **Live prices:** each shop answers on its own, so fast shops show up first and a broken one stops nobody.
- **Parts that fit:** boards by socket, memory by type, and a hint if the power supply is too weak or the cooler is missing.
- **Three ways to buy:** the cheapest offers, the longest warranty, or everything from one shop.
- **Easy to share:** the build is stored in the address. Copy the list, send it with WhatsApp, or save it for Excel.
- **Careful with bad data:** used parts, laptops, complete PCs and obvious typing mistakes are not picked.
- **Quick search:** one part, all offers, with filters for kind and stock.
- **Light and dark:** the site follows your browser. The button in the header changes it, and your choice is remembered.

| Shopping list | Search for one part |
| --- | --- |
| ![Shopping list with three ways to buy and a total](docs/images/list.webp) | ![Search results for Ryzen 7, sorted by price](docs/images/search.webp) |

![The same page in the light and the dark theme](docs/images/dark.webp)

On phones the board turns into a list, and the total stays in view:

<p>
  <img src="docs/images/phone1.webp" width="240" alt="Offers for a processor on a phone">
  <img src="docs/images/phone2.webp" width="240" alt="Parts on the board on a phone">
  <img src="docs/images/phone3.webp" width="240" alt="Shopping list on a phone">
</p>

## Shops

| Shop | How it is read |
| --- | --- |
| [PC Builders](https://pcbuilders.lk), [MD Computers](https://mdcomputers.lk) | Public product interface of WooCommerce |
| [TechZone](https://techzone.lk), [Game Street](https://gamestreet.lk), [Nanotek](https://www.nanotek.lk), [Barclays](https://www.barclays.lk) | Search page |
| [Chama Computers](https://www.chamacomputers.lk) | Linked only, because its `robots.txt` does not allow automated searches |

TechZone, Game Street and MD Computers block all data centres, so the hosted site cannot read them and links to their
search instead. If you run the project on your own computer in Sri Lanka, all six shops answer. PC Builders lets other
websites use its product interface, so the browser of the visitor asks it directly.

The site follows the `robots.txt` of every shop, including waiting times. It says openly who is asking, sends one
request at a time to a shop, and keeps answers for 30 minutes.

## Run it on your computer

Needs Node.js 22. There is no database and no key to set up.

```bash
git clone https://github.com/Dulaj007/sri-lanka-pc-price-comparator.git
cd sri-lanka-pc-price-comparator
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the site |
| `npm run lint` | Checks the code style |
| `npm run typecheck` | Checks the types |
| `npm test` | Tests titles, compatibility, `robots.txt` rules, traces, and the themes with their contrast |

If you host it yourself, set `NEXT_PUBLIC_SITE_URL` to your address. It is used for link previews and the sitemap.

## Interface for programs

```
GET /api/search?q=rtx 5060
GET /api/search?part=rtx-5060&shop=nanotek.lk
```

`q` is a free text, and `part` is the id of a choice in [lib/parts.ts](lib/parts.ts). Without `shop`, all shops are
asked. A listing looks like this:

```json
{
  "shop": "nanotek.lk",
  "title": "ASUS Dual GeForce RTX 5060 8GB OC GDDR7",
  "price": 199000,
  "url": "https://www.nanotek.lk/...",
  "inStock": true,
  "warrantyMonths": 36,
  "kind": "gpu"
}
```

`inStock` is `null` if the shop does not say. A shop that does not answer has `"ok": false` and an `error`.

## How the code is organized

| Folder | Content |
| --- | --- |
| [lib/scrapers](lib/scrapers) | One file per shop |
| [lib/http.ts](lib/http.ts), [lib/robots.ts](lib/robots.ts) | Requests, waiting times and rules of the shops |
| [lib/listing.ts](lib/listing.ts) | Reads kind, socket, memory, size and warranty from a title |
| [lib/parts.ts](lib/parts.ts), [lib/build.ts](lib/build.ts) | Choices, what fits together, and how offers are picked |
| [components/build](components/build) | The board and the shopping list |
| [lib/theme.ts](lib/theme.ts), [app/globals.css](app/globals.css) | The light and the dark theme |
| [tests](tests) | Real titles from the shops that were difficult to read |

### Add a shop

1. Check that its `robots.txt` allows the search page.
2. Add it to [lib/shops.ts](lib/shops.ts).
3. Write a function in [lib/scrapers](lib/scrapers) that returns listings for a text, and add it to
   [lib/scrapers/index.ts](lib/scrapers/index.ts).

## Good to know

This is an independent project for learning. It has no connection to the shops and earns nothing from the links. Prices
can be wrong or out of date, and delivery is not included, so check at the shop before you buy.
