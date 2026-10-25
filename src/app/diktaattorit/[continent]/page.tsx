import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/services/metadata";
import { Box } from "@/components/ui";
import DictatorList from "@/components/dictator/DictatorList";
import Markdown from "@/components/Markdown";
import SectionHeading from "@/components/SectionHeading";
import { sortBySortName } from "@/services/dictator";
import ContentBox from "@/components/layout/ContentBox";
import { getContinentPage, getContinentParams } from "@/services/content";

type Params = { continent: string };
type PageProps = { params: Promise<Params> };

export async function generateStaticParams(): Promise<Params[]> {
  return getContinentParams();
}

export async function generateMetadata({
  params
}: PageProps): Promise<Metadata> {
  const p = await params;
  const data = await getContinentPage(p);
  if (!data) {
    return {};
  }
  const { continent } = data;
  return pageMetadata({
    title: `Diktaattorit, ${continent.name}`,
    path: `/diktaattorit/${p.continent}`
  });
}

export default async function ContinentPage({ params }: PageProps) {
  const data = await getContinentPage(await params);
  if (!data) {
    notFound();
  }

  const { continent, dictators } = data;

  /*
  const dictators = continent.country
    ? continent.country
        .map((c) => c.dictator)
        .filter((d) => d)
        .flat()
    : [];
    */
  const sortedDictators = sortBySortName(dictators);

  const title = `Diktaattorit, ${continent.name}`;

  return (
    <ContentBox>
      <SectionHeading>{title}</SectionHeading>

      {continent.description && (
        <Markdown>{continent.description.description}</Markdown>
      )}

      <Box>
        <DictatorList dictators={sortedDictators} />
      </Box>
    </ContentBox>
  );
}
