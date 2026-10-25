// Everything the sitemap lists.
// Read from Contentful's GraphQL API; see DIRECTUS.md for the move to Directus.
import { gql } from "graphql-request";
import { graphQLClient } from "@/services/graphql";
import type { Country, Dictator, FakeNewsItem, TaxonomyTerm } from "@/types";

export type SitemapContent = {
  dictators: Dictator[];
  countries: Country[];
  fakeNews: FakeNewsItem[];
  taxonomyTerms: TaxonomyTerm[];
};

/** Everything the sitemap lists. */
export const getSitemapContent = async (): Promise<SitemapContent> => {
  const query = gql`
    query SitemapStuff($locale: String!) {
      dictatorCollection(locale: $locale, limit: 150) {
        items {
          slug
          canonicalRanking
        }
      }
      countryCollection(locale: $locale, limit: 150) {
        items {
          slug
          continent {
            slug
          }
        }
      }
      propagandaCollection(locale: $locale, limit: 300) {
        items {
          date
          slug
        }
      }
      taxonomyTermCollection {
        items {
          slug
        }
      }
    }
  `;

  const res = await graphQLClient.request<{
    dictatorCollection: { items: Dictator[] };
    countryCollection: { items: Country[] };
    propagandaCollection: { items: FakeNewsItem[] };
    taxonomyTermCollection: { items: TaxonomyTerm[] };
  }>(query, { locale: process.env.NEXT_PUBLIC_LOCALE });

  return {
    dictators: res.dictatorCollection.items,
    countries: res.countryCollection.items,
    fakeNews: res.propagandaCollection.items,
    taxonomyTerms: res.taxonomyTermCollection.items
  };
};
