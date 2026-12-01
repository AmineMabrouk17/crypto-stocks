import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { AssetDetailView } from "@/components/asset/AssetDetailView";
import { AssetHeaderSearch } from "@/components/layout/AssetHeaderSearch";
import { ThemeToggle } from "@/components/motion/theme-toggle";
import { resolveAsset } from "@/lib/resolveAssetCached";

interface AssetPageProps {
  params: Promise<{ symbol: string }>;
  searchParams: Promise<{ id?: string }>;
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export async function generateMetadata({ params, searchParams }: AssetPageProps): Promise<Metadata> {
  const { symbol } = await params;
  const { id } = await searchParams;
  const { asset, summary } = await resolveAsset(symbol, id);
  const title = `${asset.name} (${asset.symbol}) — Crypto & Stocks Dashboard`;
  const description = truncate(summary, 200);

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary", title, description },
  };
}

export default async function AssetPage({ params, searchParams }: AssetPageProps) {
  const { symbol } = await params;
  const { id } = await searchParams;
  const { asset } = await resolveAsset(symbol, id);

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-50 border-b border-black/[0.06] bg-white/70 backdrop-blur-xl transition-all dark:border-white/[0.06] dark:bg-bento-bg/75">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-4 px-4 py-3 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" aria-label="Crypto & Stocks Dashboard — back to the dashboard" className="shrink-0">
              <img src="/logo.svg" alt="" className="h-9 w-9" />
            </Link>
            <div className="min-w-0">
              <Link
                href="/"
                className="font-mono text-[11px] text-zinc-500 hover:text-zinc-800 hover:underline dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                ← All assets
              </Link>
              <h1 className="flex min-w-0 items-baseline gap-2 text-sm font-bold tracking-tight text-zinc-900 dark:text-white">
                <span className="truncate">{asset.name}</span>{" "}
                <span className="shrink-0 font-mono text-xs font-medium uppercase text-zinc-500 dark:text-zinc-400">
                  {asset.symbol}
                </span>
              </h1>
            </div>
          </div>

          {/* Search stays available one level deep: inline from md, and as a
              way back to the dashboard search below it. */}
          <div className="hidden w-full max-w-md flex-1 md:block">
            <AssetHeaderSearch />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              aria-label="Search assets on the dashboard"
              className="focus-ring flex h-9 items-center gap-1.5 rounded-xl border border-black/10 bg-white/50 px-3 text-xs font-medium text-zinc-600 shadow-sm transition hover:bg-black/5 md:hidden dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.06]"
            >
              <Search className="h-4 w-4" aria-hidden />
              Search
            </Link>
            <ThemeToggle
              variant="circle"
              start="top-right"
              iconClassName="h-4 w-4"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-white/50 text-zinc-600 shadow-sm transition hover:bg-black/5 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.06]"
            />
          </div>
        </div>
      </header>
      <AssetDetailView asset={asset} />
    </div>
  );
}

