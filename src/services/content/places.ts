// Continents and countries, with their dictators.
// Read from Contentful's GraphQL API; see DIRECTUS.md for the move to Directus.
import { cache } from "react";
import { gql } from "graphql-request";
import { graphQLClient } from "@/services/graphql";
import type { Continent, Country, Dictator } from "@/types";

export const getContinentPage = cache(
  async (params: {
    continent: string;
  }): Promise<{ continent: Continent; dictators: Dictator[] } | undefined> => {
    const query = gql`
      query Continent($locale: String!, $slug: String!) {
        continentCollection(locale: $locale, limit: 1, where: { slug: $slug }) {
          items {
            name
            slug
            linkedFrom {
              countryCollection {
                items {
                  linkedFrom {
                    dictatorCollection(limit: 5) {
                      items {
                        sys {
                          id
                        }
                        sortName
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
                        reignsCollection(limit: 3) {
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
          }
        }
      }
    `;

    const ret = await graphQLClient.request(query, {
      locale: "fi",
      slug: params.continent
    });

    if (ret.continentCollection.items.length === 0) {
      return undefined;
    }

    const continent = ret.continentCollection.items[0] as Continent;

    const dictators =
      ret.continentCollection.items[0].linkedFrom.countryCollection.items
        .map(
          (c: { linkedFrom: { dictatorCollection: { items: Dictator[] } } }) =>
            c.linkedFrom.dictatorCollection.items
        )
        .flat() as Dictator[];

    return {
      dictators,
      continent
    };
  }
);

export async function getContinentParams(): Promise<{ continent: string }[]> {
  const query = gql`
    query Continent($locale: String!) {
      continentCollection(locale: $locale) {
        items {
          slug
        }
      }
    }
  `;

  const ret = await graphQLClient.request(query, {
    locale: "fi"
  });

  return ret.continentCollection.items
    .map((i: { slug: string }) => ({
      params: {
        continent: i.slug
      }
    }))
    .slice(0, 2)
    .map((p: { params: { continent: string } }) => p.params);
}

export const getCountryPage = cache(
  async (params: {
    continent: string;
    country: string;
  }): Promise<{ country: Country; dictators: Dictator[] } | undefined> => {
    const query = gql`
      query Country($locale: String!, $slug: String!) {
        countryCollection(locale: $locale, limit: 1, where: { slug: $slug }) {
          items {
            sys {
              id
            }
            slug
            continent {
              slug
            }
            name
            linkedFrom {
              dictatorCollection(limit: 5) {
                items {
                  sys {
                    id
                  }
                  sortName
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
                  reignsCollection(limit: 3) {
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

    const ret = await graphQLClient.request(query, {
      locale: "fi",
      slug: params.country
    });

    if (ret.countryCollection.items.length === 0) {
      return undefined;
    }

    const country = ret.countryCollection.items[0] as Country;

    if (country.continent.slug !== params.continent) {
      return undefined;
    }

    const dictators = ret.countryCollection.items[0].linkedFrom
      .dictatorCollection.items as Dictator[];

    return {
      dictators,
      country
    };
  }
);

export async function getCountryParams(): Promise<
  { continent: string; country: string }[]
> {
  const query = gql`
    query CountryPaths($locale: String!) {
      countryCollection(locale: $locale) {
        items {
          slug
          continent {
            slug
          }
        }
      }
    }
  `;

  const ret = await graphQLClient.request(query, {
    locale: "fi"
  });

  return ret.countryCollection.items
    .map((i: { slug: string; continent: { slug: string } }) => ({
      params: {
        continent: i.continent.slug,
        country: i.slug
      }
    }))
    .slice(0, 2)
    .map((p: { params: { continent: string; country: string } }) => p.params);
}
