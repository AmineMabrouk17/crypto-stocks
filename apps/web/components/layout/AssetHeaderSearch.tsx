"use client";

import type { AssetRef } from "@crypto-stocks/lib";
import { useRouter } from "next/navigation";
import { AssetSearchBar } from "../dashboard/AssetSearchBar";

/**
 * The detail route keeps the app's search control. Selecting a result has to
 * move the route as well as the shared selection, otherwise the header would
 * keep describing the old asset while the chart below it changed.
 */
export function AssetHeaderSearch() {
  const router = useRouter();

  return (
    <AssetSearchBar
      onSelect={(asset: AssetRef) => {
        router.push(
          asset.kind === "crypto"
            ? `/asset/${asset.symbol}?id=${encodeURIComponent(asset.id)}`
            : `/asset/${asset.symbol}`,
        );
      }}
    />
  );
}
