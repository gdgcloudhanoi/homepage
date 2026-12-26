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
| `pnpm test`                       | Needs the local database container, and empties `gdgcloudhanoi_test_homepage` in it. `MONGODB_TEST_URI` names another one |
| `pnpm build`                      | Never opens the database                                          |

`test/pages.test.ts` starts the last build and reads the metadata, headings and ids of every page. Run `pnpm build` before `pnpm test`; without a build it is skipped.

`test/contract.test.ts` compares the test data, the indexes, the choices of the registration form and the copied ticket code with the backend's own, when its repository is at `../backend` (or `BACKEND_DIR`). It is skipped otherwise.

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
- **The page of a photo** loads that photo first. The tiles behind it load once the viewer is closed.
- **Pages a visitor has left** stay in the document, hidden, because of Cache Components. `components/page-frame.tsx` takes their ids away until they show again, so that `#main` or `#register` lead to the page on the screen, and lets Tab start at the top after a navigation. It also tells Next about links to such an id, or Back would not return to that page.
- **The home page** shows the pinned photos. It waits at most 1.5 seconds for them, then uses the ones the instance read last, for up to an hour, or leaves them out. It never falls back to the 20 photos when there is a database, because one of them may have been hidden.
- **When the database cannot be reached**, queries fail at once for 3 seconds before one tries again.
- **Several instances:** both caches are in the memory of one instance. Each instance reads the database for itself, at most once a minute per query, and two instances can differ for up to a minute. `revalidateTag("album")` would only reach the instance it runs on. If that gets too expensive, set a shared `cacheHandlers.default` in `next.config.ts`; the code stays the same.
- **Photo files** (`/media/<id>`, `/media/<id>/thumb`, `/photos/download/<id>`) may stay in a browser or CDN for an hour. After that they are checked again, which costs a small read of the database and no transfer. So a hidden photo is gone within about an hour, or at once if the CDN is purged.
- **Image sizes:** photos of the database are never resized by `next/image`: tiles use the 640px copy and the viewer the large one. The optimizer's cache keeps what it has when it cannot read the original again, so a hidden photo would stay in it. `images.localPatterns` in `next.config.ts` refuses them. The files in `public/` do go through it.
- **Short links** (`/s/<key>`) are never cached outside, so that edits, expiry and the count work, also for a 308.

## Registration

- **Events:** `content/registration.ts` lists the events people can register for, with the instants the registration opens and closes (always with `+07:00`) and what the mail says. `window: null` is closed for good. The event also has to exist in the database, under the same id, and its page has to be `/events/<id>`.
- **What happens** (`lib/registration/register.ts`): the event has to be open at that moment, the form is checked, the attempt is counted, the registration is stored and counted in one transaction, and then the ticket is signed and mailed. When the mail does not go out, the registration stays and the page gets the ticket to show. When it does, the page does not get it, because nobody has proven that the address is theirs.
- **Time:** at most 6 seconds for the database, 7 for the mail and 1.5 for the log of mails.
- **Limits:** 300 complete forms per hour from one address (an IPv6 network counts as one) and 10 per email. A form with mistakes does not count. When the count cannot be read, nobody registers: the registration needs the same database.
- **Many at once:** all registrations of an event write one document, so an instance stores them one after another. With a round trip of 10 ms to the database that is about 15 per second.
- **Logs** hold no names, addresses, emails or tickets. Watch for `[registration]`, `[mail]` and `[ticket]`.
- **Tickets:** `lib/tickets/ticket.ts` is a copy of the backend's file; change it there first. `docs/TICKET.md` there is the format, and how to change the key. While tickets of the older key are in use, put its public half in `TICKET_PUBLIC_KEY` here: opening such a ticket then gives a new one.

- **Two copies of an event page:** `page.tsx` is prerendered and shows the event with registration closed. `live/page.tsx` is rendered for each request. `proxy.ts` answers with the live one from the moment the event has a window until it closes, for every address with `?ticket=`, and for every form. So the page follows the clock without a deployment.
- **The ticket page** is `/events/<id>?ticket=<ticket>`, also after the event. The server checks the signature. The response has `Referrer-Policy: no-referrer` and `Cache-Control: private, no-store`. Analytics must never get that address, and neither may the request logs in front of the site.

### Opening registration for a new event

1. The event has to be in the database. Its id there is its id here and in the tickets.
2. Add it to `content/registration.ts`: the instants it opens and closes, what the ticket and the mail say, and two pictures for the mail at public https addresses.
3. Make `app/(event)/events/<id>/page.tsx` and `live/page.tsx` like those of `devfest-cloud-2026`: one component for both, with the wording for each status in the content of the event. The section with the form has `id="register"`. Its parts are in `components/registration/`: `<Registration>` is the form and `<TicketSection>` the ticket.
4. Run `pnpm check:content`, and try it as below. The production configuration is in the last section.
5. Deploy before the opening. To change the hours or to close early, change the window and deploy again.

### Trying it on your machine

With the database of the section above:

```bash
# In .env: REGISTRATION_TRIAL_EVENT=devfest-cloud-2026
pnpm dev:ticket-key --write   # once
pnpm dev:mailbox              # in a second terminal; mails go to .mail/, and it prints the ticket link
pnpm dev
```

`pnpm dev:mailbox --refuse` and `--hang` show what happens when a mail does not go out.

## Search engines and sharing

- **`SITE_ENV=production`** is what makes a deployment the public site, and nothing else does: not the host, not the build. Without it every response has `X-Robots-Tag: noindex, nofollow`. `robots.txt` stays open there, because a crawler that may not open a page never sees that header.
- **`app/sitemap.ts`** has the pages that are worth finding. A new page has to be added there and in `test/pages.test.ts`, which fails until it is.
- **Photo pages** are not in the sitemap. Those without a description of their own, which is all but the 20 of `lib/photos.ts`, are `noindex`: they differ in nothing but the time.
- **When the database is away**, `/photos` and the photo pages answer crawlers with 503, and visitors with the page that says so (200, `noindex`).
- **Structured data** is in `lib/structured-data.ts`. It repeats what the page says and leaves out what is not known. `startsAt` and `endsAt` of an event are in its content, next to the text they repeat.

## Analytics

- **Where:** only at `gdgcloudhanoi.dev`, in a production build with `GA_MEASUREMENT_ID`. The browser asks `/measurement-id` for it after the page has loaded, so pages stay prerendered and one build serves every deployment. A change takes up to an hour to reach a browser that has the old answer.
- **Consent** (`lib/analytics.ts`): everything is denied until a visitor agrees, and Google then only gets pings without cookies. Signals for ads are always denied. The answer is in `localStorage` under `analytics-consent`, the key of the old site.
- **Addresses** are sent without their query, but for `utm_*`. A page that is opened with `?ticket=` never loads `gtag.js`, and neither do the pages opened from it by a link until the next full load. So opening a ticket is not counted.
- **Events:** `track()` takes no names, addresses or text that a person typed. Each event names its page.
- **In Google Analytics**, under Enhanced measurement of the web stream, turn off "Page changes based on browser history events", or pages are counted twice, and also "Site search" and "Form interactions". The first two would read the address by themselves.

## Production

- `SITE_ENV=production`, or search engines may not list the site, and `GA_MEASUREMENT_ID`.
- `MONGODB_URI` with `MONGODB-OIDC`, and `STORAGE_BUCKET`: see `.env.example`. Both sign in as the service account of the instance, through the metadata server; there is no key.
- That account needs to read and write the database (`roles/datastore.user`), and to read the bucket (`roles/storage.objectViewer`).
- For an event with registration: `TICKET_PRIVATE_KEY`, `SMTP_*` and `TRUSTED_PROXIES`. Its public key goes to the backend and cms first. A missing or wrong value does not stop the site, only registering, with a line in the log.
