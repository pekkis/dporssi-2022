import type { Metadata } from "next";
import { pageMetadata } from "@/services/metadata";
import BrowserDictatorSearch from "@/components/dictator-search/BrowserDictatorSearch";
import { Box, Paragraph } from "@/components/ui";
import { sprinkles } from "@/styles/sprinkles.css";
import SectionHeading from "@/components/SectionHeading";
import InternalLink from "@/components/InternalLink";
import { Locale, url } from "@/services/url";
import ContentBox from "@/components/layout/ContentBox";
import { getSearchDictators } from "@/services/content";

// Regenerated every 12 hours, as before.
export const revalidate = 43200;

export const metadata: Metadata = pageMetadata({
  title: "Diktaattorihaku",
  path: "/diktaattorihaku"
});

export default async function DictatorsPage() {
  const { dictators } = await getSearchDictators();
  const title = "Diktaattorihaku";

  return (
    <ContentBox>
      <SectionHeading>{title}</SectionHeading>

      <Paragraph>
        Tässä he nyt ovat, kaikki Diktaattoripörssin tuntemat diktaattorit. Jos
        joku puuttuu, kerro ihmeessä siitä{" "}
        <InternalLink
          to={url("guestbookIndex", process.env.NEXT_PUBLIC_LOCALE as Locale)()}
        >
          vieraskirjassa
        </InternalLink>
        .
      </Paragraph>

      <Box className={sprinkles({ my: 4 })}>
        <BrowserDictatorSearch dictators={dictators} />
      </Box>
    </ContentBox>
  );
}
