import Link from "next/link";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="text-7xl">🚽</div>
      <div>
        <h1 className="text-2xl font-black text-accent">You&apos;re offline</h1>
        <p className="mt-2 text-sm text-muted">
          No signal detected. Even the throne has its quiet moments.
        </p>
      </div>
      <Link
        href="/"
        className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
      >
        Try again
      </Link>
    </div>
  );
}
