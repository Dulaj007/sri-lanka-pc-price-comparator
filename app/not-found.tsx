import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl py-16">
      <h1 className="wide text-4xl font-extrabold">This slot is empty</h1>
      <p className="mt-3 text-lg text-soft">There is no page at this address.</p>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-ink px-5 py-3 font-bold text-sheet">Build a PC</Link>
    </div>
  );
}
