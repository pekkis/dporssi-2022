# Contentful → Directus migration plan

Status: **step 1 done** (2026-10-25): the data layer; the rest is a plan. Decisions marked **Open** are the
maintainer's to make before the step that needs them.

## Goal

Move Diktaattoripörssi's content out of Contentful into a self-hosted Directus, and serve its
images through our own imgproxy. Nothing on the site should change visibly, and every URL
keeps working.

**Out of scope here:** user data, which stays in Firebase, and the guestbook, which follows in
phase 2 (see the end).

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
5. **Host name: `cms.diktaattoriporssi.com`.**
6. **No user data on our server:** logins and users' own rankings stay in Firebase. The
   guestbook (public posts under a pen name, no accounts) moves to Directus in phase 2.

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
  Postgres 18 and Redis 8 in containers, like cms.pekkis.eu, at `cms.diktaattoriporssi.com`.
  Directus is database-first: collections are ordinary Postgres tables and fields are
  columns, so the data stays reachable with plain SQL and `pg_dump`. Directus 12 Core is enough: this site needs no licensed
  features (no SSO, no custom permission rules).
- **The site reads Directus over REST with `@directus/sdk`** (typed, the same as pekkis.eu).
  Why not GraphQL (2026-10-25): the queries are rewritten either way (Contentful's and
  Directus's GraphQL schemas differ); the SDK infers result types from the schema and the
  requested `fields`, with no code generation; REST reads are `GET`s, which Next's data cache
  stores and tags for `revalidateTag` (GraphQL `POST`s aren't cached); and REST is Directus's
  primary interface.
  The 18 GraphQL queries now sit in a typed data layer, `src/services/content/` (by topic:
  dictators, places, classification, fake news, front page, sitemap), so the pages don't know
  where content comes from. The swap changes those modules, not the pages.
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

1. **Data layer, still on Contentful. ✅ Done 2026-10-25.** The 18 queries moved into
   `src/services/content/` behind 18 typed functions (`getDictatorPage(slug)`,
   `getFrontPage()`, `getFakeNewsPage(page, perPage)`, …); pages import only
   `@/services/content`. What the URL decides stays in the pages (page numbers, the fake news
   date check, 404s). No visible change: verified with the screenshot comparison.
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

## Phase 2: the guestbook; users stay in Firebase

Decided 2026-10-25: **no user data on our server.**

- **Logins stay in Firebase Auth** (Google), and so do **users' own rankings** (`users` in
  Firestore, keyed by email address: user data). The Firebase service account key is
  currently revoked; it needs a new one for logins and own rankings to work again.
- **The guestbook moves to Directus** in phase 2: a `guestbook` collection (author, text,
  date, reply), a one-off copy from Firestore, and the site writing new posts server-side
  with a create-only token. Posts are public texts under a pen name, with no accounts or
  emails, so they're content, not user data. The chairman's reply is edited in Directus.
- **Before it reopens,** the guestbook needs working bot protection (it's closed now, in the
  form and in the API), and the Contentful backup of the old entries can go only after that.

## Open questions

None at the moment.
