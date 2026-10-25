// Dictators: one dictator's page, the ranking, the search, and "Oma pörssi".
// Read from Contentful's GraphQL API; see DIRECTUS.md for the move to Directus.
import { cache } from "react";
import { gql } from "graphql-request";
import { findIndex, slice } from "ramda";
import { graphQLClient } from "@/services/graphql";
import { sortByCanonicalRanking, sortBySortName } from "@/services/dictator";
import type { Dictator } from "@/types";
import type { Paged } from "./types";

export const getSearchDictators = async (): Promise<{
  dictators: Dictator[];
}> => {
  const query = gql`
    query DictatorSearch($locale: String!) {
      dictatorCollection(locale: $locale, limit: 150) {
        total
        items {
          sys {
            id
          }
          slug
          name
          canonicalRanking
          sortName
          listedAt
          majorStoryUpdateAt
          lifespan {
            start
            end
          }
          reignsCollection(limit: 5) {
            items {
              start
              end
            }
          }
          primaryImage {
            width
            height
            url
            title
            description
          }
        }
      }
    }
  `;

  const res = await graphQLClient.request(query, {
    locale: "fi"
  });

  return {
    dictators: res.dictatorCollection.items as Dictator[]
  };
};

export type DictatorPage = {
  dictator: Dictator;
  alphabeticalNeighbours: Dictator[];
  canonicalNeighbours: Dictator[];
};

export const getDictatorPage = cache(
  async (slug: string): Promise<DictatorPage | undefined> => {
    const query = gql`
      query DictatorItemPage($locale: String!, $slug: String!) {
        contextCollection: dictatorCollection(locale: $locale, limit: 150) {
          items {
            canonicalRanking
            name
            slug
            sortName
            sys {
              id
            }
          }
        }

        dictatorCollection(locale: $locale, where: { slug: $slug }, limit: 1) {
          items {
            sys {
              id
            }
            canonicalRanking
            aka
            slug
            name
            titles
            wikipedia
            podcast
            country {
              name
              slug
              continent {
                name
                slug
              }
            }
            synopsis
            story
            lifespan {
              start
              end
            }
            taxonomyCollection {
              items {
                name
                slug
              }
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
    `;

    const res = await graphQLClient.request(query, {
      locale: "fi",
      slug
    });

    const dictator: Dictator = res.dictatorCollection.items[0];

    if (!dictator) {
      return undefined;
    }

    const contextDictators: Dictator[] = res.contextCollection.items;

    const alphabeticalDictators = sortBySortName(contextDictators);
    const canonicalDictators = sortByCanonicalRanking(contextDictators);

    const myIndex = findIndex(
      (ad) => ad.sys.id === dictator.sys.id,
      alphabeticalDictators
    );

    const alphabeticalNeighbours = slice(
      Math.max(0, myIndex - 1),
      myIndex + 2,
      alphabeticalDictators
    );

    const canonicalNeighbours = dictator.canonicalRanking
      ? slice(
          Math.max(0, dictator.canonicalRanking - 2),
          dictator.canonicalRanking + 1,
          canonicalDictators
        )
      : [];

    return {
      dictator,
      alphabeticalNeighbours,
      canonicalNeighbours
    };
  }
);

export async function getDictatorParams(): Promise<{ slug: string }[]> {
  const query = gql`
    query DictatorPaths($locale: String!) {
      dictatorCollection(
        locale: $locale
        limit: 10
        order: [canonicalRanking_ASC]
      ) {
        items {
          slug
        }
      }
    }
  `;

  const res = await graphQLClient.request<{
    dictatorCollection: { items: { slug: string }[] };
  }>(query, { locale: "fi" });

  return res.dictatorCollection.items
    .map((d) => ({
      params: { slug: d.slug }
    }))
    .map((p: { params: { slug: string } }) => p.params);
}

export const getRankedDictatorsPage = cache(
  async (page: number, perPage: number): Promise<Paged<Dictator>> => {
    const query = gql`
      query DictatorIndexPage($locale: String!, $skip: Int!) {
        dictatorCollection(
          locale: $locale
          limit: 10
          skip: $skip
          where: { canonicalRanking_exists: true }
          order: [canonicalRanking_ASC]
        ) {
          total
          items {
            sys {
              id
            }
            canonicalRanking
            slug
            name
            country {
              name
              slug
              continent {
                name
                slug
              }
            }
            synopsis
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
    `;

    const res = await graphQLClient.request<{
      dictatorCollection: { total: number; items: Dictator[] };
    }>(query, { locale: "fi", skip: (page - 1) * perPage });

    return {
      items: res.dictatorCollection.items,
      total: res.dictatorCollection.total
    };
  }
);

/** How many dictators have a ranking (the ranking's length). */
export const getRankedDictatorCount = async (): Promise<number> => {
  const query = gql`
    query DictatorPaths($locale: String!) {
      dictatorCollection(
        locale: $locale
        where: { canonicalRanking_exists: true }
      ) {
        items {
          slug
        }
      }
    }
  `;

  const res = await graphQLClient.request<{
    dictatorCollection: { items: { slug: string }[] };
  }>(query, { locale: "fi" });

  return res.dictatorCollection.items.length;
};

/** Every dictator, for ordering in "Oma pörssi". */
export const getOwnRankingDictators = async (): Promise<Dictator[]> => {
  const query = gql`
    query OwnRankingPage($locale: String!) {
      dictatorCollection(locale: $locale, limit: 200) {
        total
        items {
          sys {
            id
          }
          canonicalRanking
          slug
          name
          country {
            name
            slug
            continent {
              name
              slug
            }
          }
          sortName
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
  `;

  const res = await graphQLClient.request<{
    dictatorCollection: { items: Dictator[] };
  }>(query, { locale: "fi" });

  return res.dictatorCollection.items;
};
