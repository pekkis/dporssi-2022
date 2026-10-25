// The classification: taxonomy terms and their dictators.
// Read from Contentful's GraphQL API; see DIRECTUS.md for the move to Directus.
import { cache } from "react";
import { gql } from "graphql-request";
import { graphQLClient } from "@/services/graphql";
import type { TaxonomyTerm } from "@/types";

export const getTaxonomyTerms = async (): Promise<TaxonomyTerm[]> => {
  const query = gql`
    query ClassificationIndex($locale: String!) {
      taxonomyTermCollection(locale: $locale, order: [name_ASC]) {
        items {
          sys {
            id
          }
          slug
          name
          description
          wikipedia
          category {
            name
            weight
          }
        }
      }
    }
  `;

  const res = await graphQLClient.request<{
    taxonomyTermCollection: { items: TaxonomyTerm[] };
  }>(query, { locale: "fi" });

  return res.taxonomyTermCollection.items;
};

export const getTaxonomyTerm = cache(
  async (slug: string): Promise<TaxonomyTerm | undefined> => {
    const query = gql`
      query Classification($locale: String!, $slug: String!) {
        taxonomyTermCollection(
          locale: $locale
          where: { slug: $slug }
          limit: 1
        ) {
          items {
            sys {
              id
            }
            slug
            name
            description
            category {
              name
              weight
            }
            linkedFrom {
              dictatorCollection {
                items {
                  sys {
                    id
                  }
                  canonicalRanking
                  slug
                  name
                  sortName
                  country {
                    name
                    slug
                    continent {
                      name
                      slug
                    }
                  }
                  synopsis
                  lifespan {
                    start
                    end
                  }
                  reignsCollection {
                    items {
                      start
                      end
                    }
                  }
                  primaryImage {
                    url
                    width
                    height
                    title
                    description
                  }
                }
              }
            }
          }
        }
      }
    `;

    const res = await graphQLClient.request<{
      taxonomyTermCollection: { items: TaxonomyTerm[] };
    }>(query, { locale: "fi", slug });

    return res.taxonomyTermCollection.items[0];
  }
);

export async function getTaxonomyTermParams(): Promise<{ slug: string }[]> {
  const query = gql`
    query TaxonomyPaths($locale: String!) {
      taxonomyTermCollection(locale: $locale, order: [name_ASC], limit: 5) {
        items {
          slug
        }
      }
    }
  `;

  const res = await graphQLClient.request<{
    taxonomyTermCollection: { items: { slug: string }[] };
  }>(query, { locale: "fi" });

  return res.taxonomyTermCollection.items.map((d) => ({ slug: d.slug }));
}
