// Fake news ("valeuutiset").
// Read from Contentful's GraphQL API; see DIRECTUS.md for the move to Directus.
import { cache } from "react";
import { gql } from "graphql-request";
import { graphQLClient } from "@/services/graphql";
import { createDate } from "@/services/date";
import type { FakeNewsItem } from "@/types";
import type { Paged } from "./types";

export const getFakeNewsItem = cache(
  async (slug: string): Promise<FakeNewsItem | undefined> => {
    const query = gql`
      query PropagandaItemPage($locale: String!, $slug: String!) {
        propagandaCollection(
          locale: $locale
          where: { slug: $slug }
          limit: 1
        ) {
          items {
            title
            slug
            description
            article
            date
            image {
              title
              fileName
              size
              contentType
              url
              width
              height
              linkedFrom {
                dictatorCollection {
                  items {
                    name
                  }
                }
              }
            }
          }
        }
      }
    `;

    const res = await graphQLClient.request<{
      propagandaCollection: { items: FakeNewsItem[] };
    }>(query, { locale: process.env.NEXT_PUBLIC_LOCALE, slug });

    return res.propagandaCollection.items[0];
  }
);

export async function getFakeNewsParams(): Promise<
  { year: string; month: string; day: string; slug: string }[]
> {
  const query = gql`
    query PropagandaStaticPaths($locale: String!) {
      propagandaCollection(locale: $locale, order: [date_DESC], limit: 5) {
        items {
          slug
          date
        }
      }
    }
  `;

  const res = await graphQLClient.request<{
    propagandaCollection: { items: Pick<FakeNewsItem, "date" | "slug">[] };
  }>(query, { locale: process.env.NEXT_PUBLIC_LOCALE });

  return res.propagandaCollection.items.map((p) => {
    const date = createDate(p.date);
    return {
      year: date.toFormat("yyyy"),
      month: date.toFormat("LL"),
      day: date.toFormat("dd"),
      slug: p.slug
    };
  });
}

export const getFakeNewsPage = cache(
  async (page: number, perPage: number): Promise<Paged<FakeNewsItem>> => {
    const query = gql`
      query NewsIndexPage($locale: String!, $skip: Int!) {
        propagandaCollection(
          locale: $locale
          limit: 10
          skip: $skip
          order: [date_DESC]
        ) {
          total
          items {
            sys {
              id
            }
            date
            slug
            title
            description
          }
        }
      }
    `;

    const res = await graphQLClient.request<{
      propagandaCollection: { total: number; items: FakeNewsItem[] };
    }>(query, { locale: "fi", skip: (page - 1) * perPage });

    return {
      items: res.propagandaCollection.items,
      total: res.propagandaCollection.total
    };
  }
);
