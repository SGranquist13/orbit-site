# Orbit launch

Public marketing repository: https://github.com/SGranquist13/orbit-site

Site: https://enterorbit.dev/

Launch updates and feedback: https://github.com/SGranquist13/orbit-site/discussions

The site describes Orbit v0.5.0. Downloads: https://github.com/SGranquist13/orbit/releases/latest (the installer is not code-signed).

The lead message is checking a change before you merge it: plan approval, checks Orbit runs, review, approvals and the Change record. Preview features are labelled; statuses follow the desktop app's FEATURES.md.

Desktop stills come from the app's UI mock (`scripts/capture-app.mjs`). The hero, review, editor and voice videos were removed because they showed a feature that no longer exists; `scripts/record-clips.mjs` can record new ones.

The mobile app repository is coming soon.

Push to `main` to deploy through GitHub Actions. See README.md for local development, production builds, and custom domain configuration.

Share artwork is in `social/`; the site's link-preview image is `public/og.png`.


Custom domain enterorbit.dev is connected, with HTTPS enforced. GitHub provisions and renews its certificate.
