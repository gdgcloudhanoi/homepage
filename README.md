# GDG Cloud Hanoi homepage

The public site, on Next.js 16 with Cache Components. Read `AGENTS.md` before changing code: this version of Next.js differs from older ones, and its documentation is in `node_modules/next/dist/docs/`.

## Setup

Node 24 and pnpm 11.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Nothing else is needed. Without a database the site shows the 20 photos of `lib/photos.ts`, and short links answer 404. Previews and CI run like this.

## Checks

| Command                           |                                                                   |
| --------------------------------- | ----------------------------------------------------------------- |
| `pnpm lint`, `pnpm exec tsc --noEmit` |                                                               |
| `pnpm check:content`              | Static content against the files it names                         |
| `pnpm test`                       | Needs the local database container, and empties `gdgcloudhanoi_test_h4` in it. `MONGODB_TEST_URI` names another one |
| `pnpm build`                      | Never opens the database                                          |

`test/contract.test.ts` compares the test data and indexes with the backend's own rules, when its repository is at `../backend` (or `BACKEND_DIR`). It is skipped otherwise.

## The album on your machine

The database belongs to the `backend` repository: its `docs/DATA.md` says what this site may read and write. Use a database of your own, because `pnpm dev:album` changes the sample photos.

```bash
# In backend/: start MongoDB, then create the indexes and the sample data.
pnpm db:up
export MONGODB_URI='mongodb://localhost:27017/gdgcloudhanoi_dev?replicaSet=rs0&retryWrites=false'
pnpm db:indexes && pnpm db:seed

# Here:
cp .env.example .env
pnpm dev:album
pnpm dev
```

The sample photos have no files. `pnpm dev:album` draws one for each, with its number on it, and adds the 20 real photos, pinned, so that the links of the home page work. The files go to `.media/`, which git ignores. It refuses a database that is not on localhost or not named `gdgcloudhanoi_…`. Run it again after `pnpm db:seed`.

To try a production build with it, set `MEDIA_DIR_IN_PRODUCTION=true` for `pnpm start`.

## Data

- `lib/album.ts` is what pages use. `lib/db/` holds every query and is the only place that may import `mongodb`; a test checks it.
- The source is chosen by `MONGODB_URI` when a request arrives, so one build serves both. When it is set and the database fails, the site says so and never shows the 20 photos as if they were the album.
- **Caching:** album data is kept for a minute with `"use cache"`, and what `proxy.ts` needs for a minute in `lib/ttl-cache.ts`, because `"use cache"` has no effect there. Failures are not kept.
- **Pages:** `/`, `/photos` and `/photos/<id>` are rendered when they are requested and in one piece, so that the photos show without JavaScript. The blog posts are prerendered, and only the photos above the title come later.
- **The home page** shows the pinned photos. It waits at most 1.5 seconds for them, then uses the ones the instance read last, for up to an hour, or leaves them out. It never falls back to the 20 photos when there is a database, because one of them may have been hidden.
- **When the database cannot be reached**, queries fail at once for 3 seconds before one tries again.
- **Several instances:** both caches are in the memory of one instance. Each instance reads the database for itself, at most once a minute per query, and two instances can differ for up to a minute. `revalidateTag("album")` would only reach the instance it runs on. If that gets too expensive, set a shared `cacheHandlers.default` in `next.config.ts`; the code stays the same.
- **Photo files** (`/media/<id>`, `/media/<id>/thumb`, `/photos/download/<id>`) may stay in a browser or CDN for an hour. After that they are checked again, which costs a small read of the database and no transfer. So a hidden photo is gone within about an hour, or at once if the CDN is purged.
- **Image sizes:** photos of the database are never resized by `next/image`: tiles use the 640px copy and the viewer the large one. The optimizer's cache keeps what it has when it cannot read the original again, so a hidden photo would stay in it. `images.localPatterns` in `next.config.ts` refuses them. The files in `public/` do go through it.
- **Short links** (`/s/<key>`) are never cached outside, so that edits, expiry and the count work, also for a 308.

## Production

- `MONGODB_URI` with `MONGODB-OIDC`, and `STORAGE_BUCKET`: see `.env.example`. Both sign in as the service account of the instance, through the metadata server; there is no key.
- That account needs to read and write the database (`roles/datastore.user`), and to read the bucket (`roles/storage.objectViewer`).
