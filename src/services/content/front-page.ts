// The front page: the latest dictators and fake news, and the propaganda tube.
// Read from Contentful's GraphQL API; see DIRECTUS.md for the move to Directus.
import { gql } from "graphql-request";
import { graphQLClient } from "@/services/graphql";
import type { Dictator, FakeNewsHeadline, TubeItem, TubeVideo } from "@/types";

export type FrontPage = {
  videos: TubeItem[];
  propaganda: FakeNewsHeadline[];
  dictators: Dictator[];
};

const videosPlusUkraine = (videos: TubeVideo[]): TubeItem[] => {
  return [
    {
      ukraine: true
    },
    ...videos
  ];
};

export const getFrontPage = async (): Promise<FrontPage> => {
  const query = gql`
    query FrontPage {
      dictatorCollection(
        locale: "fi"
        limit: 10
        order: [sys_publishedAt_DESC]
      ) {
        items {
          sys {
            publishedAt
            id
          }
          name
          canonicalRanking
          slug
          majorStoryUpdateAt
          primaryImage {
            width
            height
            url
            description
            title
          }
        }
      }
      propagandaCollection(locale: "fi", order: [date_DESC], limit: 5) {
        items {
          slug
          date
          title
          sys {
            id
          }
        }
      }
      tubeCollection(
        locale: "fi"
        where: { featured: true }
        order: [weight_ASC]
      ) {
        items {
          title
          featured
          weight
          videoId
        }
      }
    }
  `;

  const res = await graphQLClient.request(query);

  return {
    propaganda: res.propagandaCollection.items,
    dictators: res.dictatorCollection.items,
    videos: videosPlusUkraine(res.tubeCollection.items)
  };
};
