# Orbit marketing site

Public product preview for Orbit desktop. The site describes Orbit desktop v0.5.0. Merge site changes for a release only after that release is published.

## Develop

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

## Publish

Live site: https://enterorbit.dev/

Every push to `main` builds and deploys through `.github/workflows/deploy.yml`. GitHub Pages must use **GitHub Actions** as its source.

To reproduce the production build in PowerShell:

```powershell
$env:SITE_URL = 'https://enterorbit.dev'
$env:BASE_PATH = '/'
npm run build
npm run preview
```

For a custom domain, configure it in Settings → Pages and set the Actions variables `SITE_URL` to the HTTPS origin and `BASE_PATH` to `/`.

Launch links live in `src/config.ts`. Download links open the latest release page; the version shown on the site is `VERSION`. Use this repository for site feedback. Watching the repository for discussions gives GitHub notifications; this is not an email waitlist.

## Media

Production videos and share artwork are in `public/`; source images used by Astro are in `src/assets/`. Social post assets are in `social/`.

The features page stills come from `scripts/capture-app.mjs`, run against Orbit's UI mock on :1556. The home page's videos come from `scripts/record-demo.mjs` and `scripts/record-small.mjs` (need ffmpeg), its stills from `scripts/capture-home.mjs`, then `scripts/build-home-shots.py` (needs Pillow), with the crops in `src/data/home-shots.json`. The older capture helpers in `scripts/` expect separately running local Orbit desktop (:1420) and mobile web (:8099) apps. `scripts/demo-orbit.mjs` provides simulated demo data. Raw captures and local QA output under `media/` are intentionally excluded from Git.


Custom domain: enterorbit.dev is connected to GitHub Pages with HTTPS enforced. Both the apex and www names are covered by the certificate.
