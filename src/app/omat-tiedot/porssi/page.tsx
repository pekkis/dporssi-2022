import type { Metadata } from "next";
import { pageMetadata } from "@/services/metadata";
import OwnRanking from "@/components/own-ranking/OwnRanking";
import { getOwnRankingDictators } from "@/services/content";

// Fetched on every request, as before (getServerSideProps).
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Oma pörssi",
  path: "/omat-tiedot/porssi"
});

export default async function OwnRankingPage() {
  const dictators = await getOwnRankingDictators();

  return <OwnRanking dictators={dictators} />;
}
