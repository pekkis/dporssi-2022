# Contentful → Directus migration plan

Status: **plan, nothing implemented yet** (2026-10-25). Decisions marked **Open** are the
maintainer's to make before the step that needs them.

## Goal

Move Diktaattoripörssi's content out of Contentful into a self-hosted Directus, and serve its
images through our own imgproxy. Nothing on the site should change visibly, and every URL
keeps working.

**Out of scope here:** user data in Firebase (logins, own rankings, the guestbook). That is a
separate decision, sketched at the end.

## Decisions

Made by the maintainer on 2026-10-25:

1. **Its own Directus instance.** One Directus instance is one project (one database, one
   schema, shared users and files); that's how Directus is meant to be run. The two sites then
   upgrade, fail and get backed up independently.
2. **Focal points come from a script** that can be run again at any time (see
   [Focal points](#focal-points)).
3. **English names everywhere:** collections and fields in English, like the code. Directus
   can show Finnish labels in its editor where wanted.
4. **The old Contentful guestbook stays as a backup** of the Firestore guestbook until the
   guestbook works again; it isn't migrated to Directus.

## Where we are

The site (Next.js App Router) reads Contentful's GraphQL API in 18 queries, all in
`src/app/**` (server components, plus `src/app/sitemap.ts`). Images are Contentful assets,
resized and cropped by Contentful's image API (`ContentfulImage`, with `f=face`).

What the space holds (counted 2026-10-25):

| Contentful type                                    |         Items | Used by the site | Notes                                                                                                     |
| -------------------------------------------------- | ------------: | ---------------- | --------------------------------------------------------------------------------------------------------- |
| `Dictator`                                         |           103 | yes              | name, slug, sortName, aka[], titles[], synopsis, story (Markdown), ranking, links, images                 |
| `Country`                                          |            78 | yes              | → `Continent`                                                                                             |
| `Continent`                                        |             7 | yes              |                                                                                                           |
| `DateRange`                                        |           213 | yes              | a dictator's reigns (many) and lifespan (one): start, end, explanation, unreliable                        |
| `TaxonomyTerm`                                     |            42 | yes              | the classification; → `TagCategory`                                                                       |
| `TagCategory`                                      |             4 | yes              | name, weight                                                                                              |
| `Propaganda`                                       |           132 | yes              | the fake news: title, slug, date, description, article (Markdown), image                                  |
| `Tube`                                             |             8 | yes              | the propaganda tube's videos (YouTube ids)                                                                |
| `Asset`                                            |           285 | partly           | images; some belong to pekkis.eu's old blog                                                               |
| `BlogPost`, `ImageReference`                       |        10, 12 | **no**           | pekkis.eu's old blog, already in Directus. Not migrated.                                                  |
| `Guestbook`                                        |           586 | **no**           | already migrated to Firestore; this copy is the **backup** until the guestbook works again. Not migrated. |
| `Ranking`, `Answer`, `Question`, `Identity`, `Tag` | 1, 0, 0, 0, 0 | **no**           | leftovers. Not migrated.                                                                                  |

## Target

```
Directus (content, files)  ──REST──▶  Next.js server components  ──▶  HTML
        │ files                                │ signed imgproxy URLs
        ▼                                      ▼
   Directus /assets  ◀──────── imgproxy (resize, crop, AVIF/WebP) ◀── browser
        │
   Flow on publish ──webhook──▶ /api/revalidate (on-demand revalidation)
```

- **Directus**, its own instance, holds the content and the original images: Directus 12,
  Postgres 18 and Redis 8 in containers, like cms.pekkis.eu. **Open:** the host name
  (`cms.diktaattoriporssi.com`?). Directus 12 Core is enough: this site needs no licensed
  features (no SSO, no custom permission rules).
- **The site reads Directus over REST with `@directus/sdk`** (typed, the same as pekkis.eu).
  The 18 GraphQL queries become a typed data layer, `src/services/content.ts`, so the pages
  stop knowing where content comes from. That also makes the swap one module, not 18 queries.
- **Images through imgproxy** (see below).
- **Updates show immediately:** a Directus Flow calls a secret-protected
  `/api/revalidate` on create/update/delete, and the site revalidates the affected pages
  (`revalidateTag`). The 12-hour ISR stays as a backstop. Today an edit can take up to
  12 hours (or a deploy) to appear.

## Content model in Directus

Collections and fields in English, snake_case; every item keeps its Contentful id in `legacy_contentful_id` (for
the migration's idempotency and any later lookups). The existing `legacyId`/`legacyUuid`
(from the even older site) carry over as they are.

| Collection       | Fields                                                                                                                                                                                                                       | Relations                                                                                           |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `continents`     | name, slug, description (Markdown)                                                                                                                                                                                           |                                                                                                     |
| `countries`      | name, slug, description                                                                                                                                                                                                      | continent → `continents` (M2O)                                                                      |
| `tag_categories` | name, slug, weight                                                                                                                                                                                                           |                                                                                                     |
| `taxonomy_terms` | name, slug, description, wikipedia                                                                                                                                                                                           | category → `tag_categories` (M2O)                                                                   |
| `dictators`      | name, slug, sort_name, aka (JSON list), titles (JSON list), canonical_ranking, synopsis, story (Markdown), podcast, wikipedia, notes, listed_at, major_story_update_at, birth, death (+ explanation, unreliable), legacy ids | country → `countries` (M2O); primary_image, wallpaper_image → files; terms ↔ `taxonomy_terms` (M2M) |
| `reigns`         | start, end, explanation, unreliable, sort                                                                                                                                                                                    | dictator → `dictators` (M2O, shown as O2M on the dictator)                                          |
| `propaganda`     | title, slug, date, description, article (Markdown)                                                                                                                                                                           | image → files                                                                                       |
| `tube_videos`    | title, slug, video_id, description, featured, nsfw, weight                                                                                                                                                                   | dictators ↔ `dictators` (M2M)                                                                       |

- **`DateRange` is split:** reigns become their own collection (many per dictator); the one
  lifespan becomes fields on the dictator (birth, death). Nothing else used `DateRange`.
- **Markdown stays Markdown** (Directus's Markdown interface). The site's Markdown rendering
  doesn't change.
- **The schema lives in git:** `directus schema snapshot` → `directus/schema.yaml`, applied
  with `directus schema apply`. A rebuilt server or a local copy gets the same model.
- **Permissions:** the Public policy reads these collections and `directus_files`, nothing
  else. The site uses no token for reading. The editor (the maintainer) uses their own user.

## Images

What the site asks of Contentful today: portraits at 30, 150 and 400 px wide, aspect ratio
0.75, `fit=fill`, **`f=face`** (crop around the face), quality 80, plus article images.

**imgproxy's face detection is a Pro feature** (`gravity:obj` with the `face` class). The
open-source version has **focal-point gravity** (`gravity:fp:x:y`) and **smart gravity**
(`gravity:sm`). [Sources: imgproxy processing docs, gravity section.]

So:

1. **Directus stores a focal point per image** (`focal_point_x`, `focal_point_y` on
   `directus_files`, set in the file editor).
2. **The site builds signed imgproxy URLs** from the Directus asset URL: `rs:fill:W:H` and
   `g:fp:x:y` from the focal point (as fractions of the image size); `g:sm` when an image has
   none. Output AVIF/WebP by the browser's `Accept`.
3. **imgproxy's allowlist** (`IMGPROXY_ALLOWED_SOURCES`) gets the Directus host. It currently
   allows only `https://cms.pekkis.eu/`.
4. **Focal points for the portraits come from a script** (below). Faces Contentful finds
   today can't be exported, so this replaces them.

`ContentfulImage` becomes an `Image` component taking a Directus file and a size; callers
keep their `config` (width, aspect ratio).

### Focal points

`scripts/focal-points.ts`, run by hand whenever needed (after the migration, after adding
dictators, after replacing a portrait):

- **Finds faces locally** with a face detection model in Node (not at request time, no
  external service), and writes the face's centre as the image's focal point in Directus.
- **Never overwrites a person's choice:** by default it only sets images that have no focal
  point yet, so points adjusted by hand in Directus stay. `--force` recomputes them all;
  `--dictator <slug>` handles one dictator; `--dry-run` only reports.
- **Covers the dictators' images** (the primary portrait and the wallpaper image); propaganda
  images can be added with a flag later.
- **Reports** what it set, and the images where it found no face or several (those get
  smart gravity until someone sets a point by hand).
- **Reaches Directus with a token** of a dedicated user that may only update
  `directus_files`, kept in `.env` (`DIRECTUS_FOCAL_POINTS_TOKEN`), never in git.
- Changed images' pages are revalidated through the same `/api/revalidate` as content edits.

## Steps

Each step is its own PR on top of `revive`/`main`, and the site keeps working after each.

1. **Data layer, still on Contentful.** Move the 18 queries into `src/services/content.ts`
   behind typed functions (`getDictator(slug)`, `getFrontPage()`, …). Pages call these only.
   No visible change; verified with the screenshot comparison.
2. **Directus instance and schema.** The container (Directus 12, Postgres 18, Redis 8, like
   cms.pekkis.eu), the collections above, public read permissions, the schema snapshot in git.
3. **Migration script** (`scripts/contentful-to-directus.ts`, run by hand, idempotent):
   - reads Contentful (the Content Delivery API, every locale-`fi` entry and the assets the
     migrated entries reference);
   - uploads the referenced assets to Directus, keeping title and description;
   - creates or updates items by `legacy_contentful_id`, relations after all items exist;
   - reports counts per collection and anything it couldn't map.
     Run against a local Directus first, compare counts and spot-check pages.
4. **Focal points** for the portraits (`scripts/focal-points.ts`), then the imgproxy URL
   builder and the `Image` component. Verified with screenshots: crops may move slightly, which is
   the one expected visual difference.
5. **Swap the data layer to Directus** (`@directus/sdk`). The pages don't change. Screenshot
   comparison against the Contentful version; every URL in the old sitemap must answer 200.
6. **On-demand revalidation:** `/api/revalidate` + a Directus Flow.
7. **Cutover:** freeze editing in Contentful, run the migration once more, deploy, verify on
   production.
8. **Clean up:** remove the Contentful client, `ContentfulImage`, `CONTENTFUL_*` variables and
   `src/bin` (the old Contentful scripts); **revoke the Contentful tokens**; export the space
   once as an archive (`contentful space export`) and keep it with the backups; then delete
   the space.

## Backups

The new Directus database and its uploads need the nightly backup the other sites get (a
`pg_dump` and the uploads folder). Today Contentful is the backup; after the cutover, ours is.
**This has to be in place before step 7.**

## Later: user data (Firebase)

Logins (Google via Firebase Auth), users' own rankings (`users` in Firestore) and the
guestbook (`guestbook` in Firestore) are a separate project. The guestbook's 586 entries were
migrated from Contentful to Firestore earlier; the Contentful copy is kept as a backup until
the guestbook works again (decided 2026-10-25), so the space's archive export in step 8 must
include it. The Firebase service account key is currently revoked, so these features don't
work at the moment anyway. Options to decide between later:

- **Keep Firebase** for auth and data: new key, nothing else changes. Not self-hosted.
- **Move the data to Directus** (rankings, guestbook as collections), with login through the
  site's own OAuth (e.g. Auth.js with Google) and the site writing to Directus with a
  server-side token. Directus's own SSO isn't an option: it's a licensed feature in Directus 12.
- Either way, the guestbook needs working bot protection before it reopens (it's closed now,
  in the form and in the API).

## Open questions

1. The Directus host name (`cms.diktaattoriporssi.com`?).
