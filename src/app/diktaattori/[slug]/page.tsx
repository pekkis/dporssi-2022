import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/services/metadata";
import Markdown from "@/components/Markdown";
import Taxonomies from "@/components/taxonomy/Taxonomies";
import Reign from "@/components/dictator/Reign";
import { Box } from "@/components/ui";
import { sprinkles } from "@/styles/sprinkles.css";
import * as styles from "@/styles/pages/dictator.css";
import DataTable from "@/components/dictator/DataTable";
import CountryLink from "@/components/dictator/CountryLink";
import RankingRow from "@/components/dictator/RankingRow";
import ExternalLink from "@/components/ExternalLink";
import { getReignDuration } from "@/services/dictator";
import NameHeading from "@/components/dictator/NameHeading";
import LifespanRow from "@/components/dictator/LifespanRow";
import AlphabeticalRow from "@/components/dictator/AlphabeticalRow";
import ContentfulImage from "@/components/contentful/ContentfulImage";
import ContentBox from "@/components/layout/ContentBox";
import { getDictatorPage, getDictatorParams } from "@/services/content";

type Params = { slug: string };
type PageProps = { params: Promise<Params> };

export async function generateStaticParams(): Promise<Params[]> {
  return getDictatorParams();
}

export async function generateMetadata({
  params
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getDictatorPage(slug);
  if (!data) {
    return {};
  }
  const { dictator } = data;
  return pageMetadata({
    title: dictator.name,
    description: dictator.synopsis,
    image: dictator.primaryImage?.url,
    path: `/diktaattori/${slug}`
  });
}

export default async function DictatorItemPage({ params }: PageProps) {
  const data = await getDictatorPage((await params).slug);
  if (!data) {
    notFound();
  }

  const { dictator, alphabeticalNeighbours, canonicalNeighbours } = data;

  const content =
    dictator.story || "Tästä diktaattorista ei vielä ole kirjoitettu tarinaa.";

  const reignDuration = getReignDuration(dictator);

  return (
    <ContentBox>
      <Box as="article" className={styles.article}>
        <Box as="header" className={styles.header}>
          <NameHeading dictator={dictator} />
          <Taxonomies taxonomy={dictator.taxonomyCollection.items} />

          {dictator.synopsis && (
            <Box className={styles.synopsis}>
              <Markdown>{dictator.synopsis}</Markdown>
            </Box>
          )}
        </Box>

        <Box as="section" className={styles.facts}>
          <Box className={styles.portrait}>
            <ContentfulImage
              data={dictator.primaryImage}
              config={{
                width: 400,
                quality: 80,
                fit: "fill",
                focus: "face",
                aspectRatio: 0.75
              }}
              alt={dictator.name}
              loading="lazy"
            />
            {/*<GatsbyImage
            alt={dictator.name}
            image={dictator.primaryImage.gatsbyImageData}
            loading="eager"
      />*/}
          </Box>

          <Box className={sprinkles({ my: 3 })}>
            <DataTable>
              <tbody>
                {dictator.canonicalRanking && (
                  <RankingRow me={dictator} neighbours={canonicalNeighbours} />
                )}

                <tr>
                  <th>Vallassa</th>
                  <td>
                    {dictator.reignsCollection.items.map((reign, i) => {
                      return (
                        <Box key={i}>
                          <Reign reign={reign} />
                        </Box>
                      );
                    })}
                    ({Math.floor(reignDuration)} päivää)
                  </td>
                </tr>

                {dictator.lifespan && (
                  <LifespanRow lifespan={dictator.lifespan} />
                )}

                <tr>
                  <th>Maa</th>
                  <td>
                    <CountryLink country={dictator.country} />
                  </td>
                </tr>

                {dictator.titles && (
                  <tr>
                    <th>Arvonimet</th>
                    <td>
                      <ul>
                        {dictator.titles.map((title) => {
                          return <li key={title}>{title}</li>;
                        })}
                      </ul>
                    </td>
                  </tr>
                )}

                {dictator.podcast && (
                  <tr>
                    <th>Ylen podcast</th>
                    <td>
                      <ExternalLink
                        to={`https://areena.yle.fi/audio/${dictator.podcast}`}
                      >
                        {dictator.name}
                      </ExternalLink>
                    </td>
                  </tr>
                )}
                {dictator.wikipedia && (
                  <tr>
                    <th>Wikipedia</th>
                    <td>
                      <ExternalLink to={dictator.wikipedia}>
                        {dictator.name}
                      </ExternalLink>
                    </td>
                  </tr>
                )}
                <AlphabeticalRow
                  me={dictator}
                  neighbours={alphabeticalNeighbours}
                />
              </tbody>
            </DataTable>
          </Box>
        </Box>

        <Box className={styles.content}>
          <Markdown>{content}</Markdown>
        </Box>
      </Box>
    </ContentBox>
  );
}
