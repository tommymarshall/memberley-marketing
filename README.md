# Memberley Marketing

Static marketing site for [memberley.com](https://memberley.com). Built with [Astro](https://astro.build) + Tailwind CSS v4.

The app itself lives in the separate `memberley-app` repo and is deployed to `app.memberley.com`. All CTAs on this site link to the app for sign-in / signup flows.

## Development

```bash
npm install
npm run dev
```

Open http://localhost:4321.

## Build

```bash
npm run build        # outputs to ./dist
npm run preview      # preview the production build locally
```

## Deploy

Deploy the `dist/` directory to any static host. Recommended: Vercel or Netlify — both auto-deploy on push.

### Vercel

1. Import the repo in Vercel.
2. Build command: `npm run build`
3. Output directory: `dist`
4. Point `memberley.com` at the Vercel project.

## Structure

```
src/
├── layouts/
│   └── Layout.astro        # html shell, fonts, meta tags
├── pages/
│   └── index.astro         # landing page
└── styles/
    └── global.css          # tailwind + design tokens
public/
└── favicon.svg
```

## App links

CTAs on this site point to the Laravel app:

- Sign in: `https://app.memberley.com/login`
- Create org / signup: `https://app.memberley.com/organization-signup`

Update these in `src/pages/index.astro` (top of frontmatter) if the app URL changes.

## Reviewing the summer design

Run `npm ci`, then `npm run dev`. On the homepage, press **E** or open **Customize preview** in the footer. Settings persist in the current browser. **Export settings** downloads a replacement for `src/config/hero.ts`. Reset local overrides after editing that file.

- Edit the six product panels in `src/config/summer.ts` and the annual plans and add-ons in `src/config/plans.ts`.
- The Check-in panel plays the Guest Passes & Fees walkthrough. The other five screens support zoom.
- Shared colors, typography and responsive behavior live in `src/styles/summer.css`. The approved artwork lives in `public/summer/`.
- Run `npm run verify` for a normal build, or `PUBLIC_MEMBERLEY_PREVIEW=true npm run verify` for an isolated review build. Review mode uses sample prices, disables analytics, chat and session detection, adds noindex, and shows the editor. Leave this variable unset for production.

For release, run `REQUIRE_PLAN_API=true npm run verify` with preview mode off after deploying the app. The build checks Starter against the plan API ($0 annual fee, 2% per transaction, all modules included every year). Only Community module choices change the renewal comparison.
