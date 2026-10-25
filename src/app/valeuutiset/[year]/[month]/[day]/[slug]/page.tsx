import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { pageMetadata } from "@/services/metadata";
import PropagandaFull from "@/components/PropagandaFull";
import { FakeNewsItem } from "@/types";
import defaultImage from "@/data/propaganda/mao-propaganda-2020.jpg";
import { createDate } from "@/services/date";
import ContentBox from "@/components/layout/ContentBox";
import { getFakeNewsItem, getFakeNewsParams } from "@/services/content";

type Params = {
  slug: string;
  year: string;
  month: string;
  day: string;
};
type PageProps = { params: Promise<Params> };

// The URL's date has to match the item's date.
const validate = (
  item: FakeNewsItem | undefined,
  params: Params
): FakeNewsItem | undefined => {
  if (!item) {
    return undefined;
  }

  const date = createDate(item.date);

  if (
    date.day !== parseInt(params.day, 10) ||
    date.month !== parseInt(params.month, 10) ||
    date.year !== parseInt(params.year, 10) ||
    item.slug !== params.slug
  ) {
    return undefined;
  }

  return item;
};

const getItem = cache(
  async (params: Params): Promise<FakeNewsItem | undefined> =>
    validate(await getFakeNewsItem(params.slug), params)
);

export async function generateStaticParams(): Promise<Params[]> {
  return getFakeNewsParams();
}

export async function generateMetadata({
  params
}: PageProps): Promise<Metadata> {
  const p = await params;
  const propaganda = await getItem(p);
  if (!propaganda) {
    return {};
  }
  return pageMetadata({
    title: propaganda.title,
    description: propaganda.description,
    path: `/valeuutiset/${p.year}/${p.month}/${p.day}/${p.slug}`
  });
}

export default async function PropagandaItemPage({ params }: PageProps) {
  const propaganda = await getItem(await params);
  if (!propaganda) {
    notFound();
  }

  return (
    <ContentBox>
      <PropagandaFull propaganda={propaganda} defaultImage={defaultImage} />
    </ContentBox>
  );
}
