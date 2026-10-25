import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/services/metadata";
import { Box } from "@/components/ui";
import DictatorList from "@/components/dictator/DictatorList";
import ContentBox from "@/components/layout/ContentBox";
import SectionHeading from "@/components/SectionHeading";
import { sortByReignStart } from "@/services/dictator";
import { getCountryPage, getCountryParams } from "@/services/content";

type Params = { continent: string; country: string };
type PageProps = { params: Promise<Params> };

export async function generateStaticParams(): Promise<Params[]> {
  return getCountryParams();
}

export async function generateMetadata({
  params
}: PageProps): Promise<Metadata> {
  const p = await params;
  const data = await getCountryPage(p);
  if (!data) {
    return {};
  }
  const { country } = data;
  return pageMetadata({
    title: `Diktaattorit, ${country.name}`,
    path: `/diktaattorit/${p.continent}/${p.country}`
  });
}

export default async function CountryPage({ params }: PageProps) {
  const data = await getCountryPage(await params);
  if (!data) {
    notFound();
  }

  const { dictators, country } = data;

  const title = `Diktaattorit, ${country.name}`;

  const sortedDictators = sortByReignStart(dictators || []);

  return (
    <ContentBox>
      <SectionHeading>{title}</SectionHeading>

      <Box>
        <DictatorList dictators={sortedDictators} />
      </Box>
    </ContentBox>
  );
}
