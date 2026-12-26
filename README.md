# Bilzing CMS Consumer

The public website renderer for [Bilzing CMS](https://github.com/phuyalgaurav/bilzing-cms-backend). One Next.js application serves sites with different navigation, layouts and content modules. Editors set up each site in the [admin dashboard](https://github.com/phuyalgaurav/bilzing-cms-admin).

## Compare two sites locally

Use Node.js 22 and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev:mock
```

Open [127.0.0.1:3000](http://127.0.0.1:3000). Stop the server and restart with the law firm experience to compare the page structure and navigation.

```sh
npm run dev:mock -- --experience law_firm
```

The [mock runner](scripts/mock.mjs) binds to loopback and discards form submissions. It also lets you reproduce failure states without a running API.

| Command | What to inspect |
| --- | --- |
| `npm run dev:mock -- --scenario empty` | Sections with no records |
| `npm run dev:mock -- --scenario read-error` | Pages when a content request fails |
| `npm run dev:mock -- --scenario submit-error` | Form feedback after an unsuccessful submission |

## How a page takes shape

1. [CMS fetch](src/lib/cms-fetch.ts) retrieves data for the site. The [manifest](src/lib/manifest.ts) describes the pages and their configuration.
2. [Experience selection](src/lib/experiences.ts) and [navigation](src/lib/site-navigation.ts) turn that configuration into a site structure.
3. [Section features](src/lib/section-features.ts) determine what each section can display. [Form workflows](src/lib/form-workflow.ts) handle visitor input.

For changes to a shared component, check both experiences and run `npm test`, `npm run typecheck` and `npm run lint`.
