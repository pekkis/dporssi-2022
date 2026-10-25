import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/services/metadata";
import { Box } from "@/components/ui";
import { sprinkles } from "@/styles/sprinkles.css";
import Markdown from "@/components/Markdown";
import DictatorList from "@/components/dictator/DictatorList";
import { sortBySortName } from "@/services/dictator";
import SectionHeading from "@/components/SectionHeading";
import SubHeading from "@/components/SubHeading";
import ContentBox from "@/components/layout/ContentBox";
import { getTaxonomyTerm, getTaxonomyTermParams } from "@/services/content";

// Regenerated every 12 hours, as before.
export const revalidate = 43200;

type Params = { slug: string };
type PageProps = { params: Promise<Params> };

export async function generateStaticParams(): Promise<Params[]> {
  return getTaxonomyTermParams();
}

export async function generateMetadata({
  params
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const taxonomy = await getTaxonomyTerm(slug);
  if (!taxonomy) {
    return {};
  }
  return pageMetadata({
    title: `Luokittelu: ${taxonomy.name}`,
    path: `/luokittelu/${slug}`
  });
}

export default async function ClassificationItemPage({ params }: PageProps) {
  const { slug } = await params;
  const taxonomy = await getTaxonomyTerm(slug);
  if (!taxonomy) {
    notFound();
  }

  const sortedDictators = sortBySortName(
    taxonomy.linkedFrom.dictatorCollection.items
  );

  return (
    <ContentBox>
      <Box className={sprinkles({ mb: 4 })}>
        <SectionHeading>Luokittelu: {taxonomy.name}</SectionHeading>

        <Markdown>{taxonomy.description}</Markdown>
      </Box>

      <Box className={sprinkles({ mt: 4 })}>
        <SubHeading>Diktaattorit</SubHeading>
        <Box>
          <DictatorList dictators={sortedDictators} />
        </Box>
      </Box>
    </ContentBox>
  );
}
