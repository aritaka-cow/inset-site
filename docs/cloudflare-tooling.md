# Cloudflare tooling for inset.page

Updated: 2026-07-16

## Installed and recommended now

| Tool | Role | Decision |
|---|---|---|
| Node.js 24.14.0 + npm | Reproducible local and CI runtime | Pinned with `.nvmrc` and `.node-version` |
| Astro 7 | Static, crawlable HTML generation | Installed locally |
| TypeScript + `astro check` | Source and content type checks | Installed locally |
| Wrangler 4 | Local Cloudflare runtime, dry runs, preview versions, production deploys | Installed locally and version-pinned |
| html-validate | Generated HTML and basic accessibility checks | Installed locally |
| `cwebp` + ImageMagick | Deterministic product-image compositing, WebP conversion, and visual contact sheets | Already available locally; the frame renderer uses `cwebp` |
| Cloudflare MCP | Documentation lookup and account-level investigation from Codex | Keep the existing integration; it complements Wrangler |
| Cloudflare Web Analytics + HTTP Analytics | Visits, page views, Core Web Vitals, and first-party outbound CTA requests | Enabled for `inset.page`; no client analytics SDK is added |

Use the project-local binaries through npm scripts. A global Wrangler install is not required.

```sh
nvm use
npm ci
npm run build
npm run preview
npm run deploy:dry-run
```

`npm run preview` builds a noindex preview and serves the same Workers Static Assets configuration used in production. `npm run deploy` deploys both the static site and the small `www` redirect Worker, changes Cloudflare state, and should be run only for an intentional release. The production script fetches `origin/main` and refuses to run unless the checkout is a clean `main` whose HEAD exactly matches `origin/main`.

## Useful later, but not needed for the initial static site

| Tool or service | Add when | Why it is deferred |
|---|---|---|
| `cloudflared` | A phone or external reviewer needs temporary access to a local build | Wrangler already covers accurate local runtime testing; a tunnel adds no value to normal development |
| Cloudflare Observatory | The production hostname is live | Measures Lighthouse and field-oriented performance without adding a package to the repository |
| Lighthouse CI | Performance regressions need a hard CI budget | Browser availability and network variation make it better as a second-stage CI gate |
| `@cloudflare/vitest-pool-workers` | Stateful Worker code, bindings, or APIs are added | The only runtime code is a pure redirect handler covered by a deterministic Node test |
| `cloudflare:test` / Miniflare APIs | Low-level Worker behavior needs direct runtime tests | Wrangler dry-run plus the redirect contract test is sufficient for the current 0.45 KiB handler |

Do not add `@astrojs/cloudflare`, the Cloudflare Vite plugin, direct Miniflare, or C3 for the current architecture. Those are useful for SSR or Worker-backed applications, while this site deliberately outputs static HTML.

## Cloudflare Workers Builds setup

Create or connect a Worker named `inset-site`; its name must match `wrangler.jsonc`.

- Production branch: `main`
- Root directory: repository root
- Build command: `npm run build`
- Production deploy command: `npm run deploy:ci`
- Non-production deploy command: `npx wrangler versions upload`
- Preview URLs: enabled

The `_headers` file applies `X-Robots-Tag: noindex, nofollow` to `workers.dev` version URLs. Preview builds also use a noindex meta tag when run through `npm run build:preview`.

The production build command validates every contracted `/go/` redirect. The deploy command uses Wrangler strict mode and then checks the live 302 status and exact `Location` for every contracted redirect. The independently deployed `inset-site-www-redirect` Worker is defined by `wrangler.www.jsonc` and only needs `npm run deploy:www` when its redirect code or route changes. It keeps `www.inset.page` from serving duplicate content while leaving apex static assets on the direct asset path.

GitHub Actions can also deploy the apex Worker through `.github/workflows/deploy-inset-page.yml` (manual `workflow_dispatch`, or called by the App Store release workflow after it merges a prepared PR). It needs the repository secrets `CLOUDFLARE_API_TOKEN` (from the **Edit Cloudflare Workers** template, scoped to this account and the `inset.page` zone) and `CLOUDFLARE_ACCOUNT_ID`, refuses to run unless the checked-out commit equals `origin/main`, and runs `npm run build` then `npm run deploy:ci`. Workers Builds is not connected to this repository as of 2026-11-20.

A third Worker, `inset-site-store-release-dispatcher` (`wrangler.dispatcher.jsonc`), has no route and only a Cron Trigger. Every 15 minutes it dispatches the App Store release workflow on GitHub while a pull request is labelled `publish-on-store-release`, because GitHub's `schedule` event proved unreliable for this repository. It uses one of the five Cron Triggers allowed on the Workers Free plan and the `GITHUB_DISPATCH_TOKEN` Worker secret. Deploy it with `npm run deploy:dispatcher` only when its code or schedule changes.

Local production deploys must use `npm run deploy` or `npm run deploy:site`; never call `npx wrangler deploy` directly. Merge the change first, then run the command from a clean, up-to-date `main`. Pull requests run a production build in GitHub Actions, and a scheduled workflow checks the live redirects hourly.

Production launch and follow-up:

1. `inset.page` is deployed through the Custom Domain declared in `wrangler.jsonc`; Cloudflare created its DNS record and certificate on 2026-07-16.
2. `inset-site-www-redirect` is deployed from `wrangler.www.jsonc`; `www.inset.page` returns a one-hop 301 to the same path and query on the apex domain.
3. Keep the ordinary `workers.dev` alias disabled; retain version preview URLs for review.
4. Configure AI Crawl Control to allow search and user-invoked agents, and block training-only crawlers according to the launch policy.
5. Web Analytics is enabled. Add the domain property and sitemap in Google Search Console.

## Compatibility contract

Workers Static Assets normally redirects `/file.html` to `/file`. The app and old public links require the exact `.html` URLs to remain usable, so `public/_redirects` internally proxies each known legacy URL with status 200. The clean canonical pages remain under `/privacy/`, `/terms/`, and `/releases/<version>/`.

The following must remain regression-tested:

- `/announcements.json`
- `/roadmap.json`
- `/privacy.html`
- `/terms.html`
- `/roadmap.html`
- `/releases/1.0.0.html` through `/releases/1.2.1.html`

## App Store CTA click tracking

Production App Store badges link to eight exact first-party paths under `/go/app-store/{locale}/{placement}`. Workers Static Assets returns a 302 to Apple's campaign link, so the click is visible in Cloudflare HTTP Analytics before the browser leaves `inset.page`. No JavaScript, cookie, database, KV, or Analytics Engine dataset is involved.

Dimensions:

- locale: `en` or `ja`
- placement: `hero`, `closing`, `pricing`, or `support`
- App Store Connect campaign: `inset_web_202607`

For a reporting window, query `httpRequestsAdaptiveGroups` for `requestSource: eyeball`, host `inset.page`, method `GET`, request paths beginning `/go/app-store/`, and response status 302. Group by `clientRequestPath`; `count` is the number of redirect requests. The GET filter excludes deployment QA performed with HEAD requests. Divide the total by Web Analytics page views or visits only after naming the denominator and time window explicitly.

These are click requests, not unique people. Reloads, repeated clicks, privacy tools, and some automated requests can change the total. CTA anchors use `nofollow` and `robots.txt` excludes `/go/` to reduce crawler noise. Preview and GitHub Pages builds keep direct App Store URLs so review traffic does not enter the production click series.

The redirect paths are static asset requests and do not invoke a Worker or paid storage product. Cloudflare states that static asset requests are free and unlimited. App Store Connect campaign reporting begins only after Apple's privacy thresholds and processing delay are met.

## SNS profile links

The owner places three stable paths on their social profiles once: `/go/x`, `/go/threads`, and `/go/instagram` (ai-management#68). Each returns a 302 to the App Store with one campaign token per medium (`x_profile_jp`, `threads_profile_jp`, `instagram_profile_jp`), so App Store Connect separates the media and Cloudflare counts the clicks by path. Because the profile keeps the same URL, a later token change (for example to `sns_hit_jp` during a hit, which needs the owner's confirmation each time) only changes the contract and `public/_redirects`, then follows the same merge, deploy, and live verification steps.

### Device routing (ai-management#61)

`/go/x`, `/go/threads`, and `/go/instagram` are the only paths listed in `wrangler.jsonc` `assets.run_worker_first`, so they alone invoke `workers/site.js`; every other path, including the other `/go/` redirects, stays on the free static asset path. The Worker reads the User-Agent (the in-app browsers of X, Instagram, and Threads keep the `iPhone`/`iPad`/`Android` token):

| Device | 302 Location |
|---|---|
| iPhone, iPad, iPod, Mac (`Macintosh`, which iPadOS Safari also sends) | the same App Store URL as the static rule (`ct=<medium>_profile_jp`) |
| Android | `https://play.google.com/store/apps/details?id=app.inset.android&referrer=utm_source%3D<medium>%26utm_medium%3Dprofile%26utm_campaign%3Dprofile_jp` |
| Anything else (Windows, Linux, link-preview bots) | `https://inset.page/ja/` when the first `Accept-Language` is Japanese, otherwise `https://inset.page/` |

Responses carry `Cache-Control: private, no-store` and `Vary: User-Agent, Accept-Language`. The static `public/_redirects` rules for the three paths stay as the contract and as the behaviour of hosts without the Worker. `scripts/sns-profile-routing.test.mjs` checks the table and that `run_worker_first` lists exactly these paths; `npm run verify:live-redirects` checks each path with the iPhone, X, Instagram, Threads, iPad, Android, Windows, and bot User-Agents in `scripts/sns-profile-user-agents.mjs`. Worker requests count toward the Workers free plan (100,000 a day), far above profile traffic; Cloudflare HTTP Analytics still counts the clicks by path as before.

Merging does not deploy. Deploy right after merging (`npm run deploy:site` from a clean `main`, or the Deploy inset.page workflow), because the hourly monitor starts checking the Android and other-device routes as soon as `main` changes.

## Paid campaign redirect contract

Paid links must exist in three places before activating spend:

1. The path, exact App Store campaign URL, and status are added to `scripts/redirect-contracts.mjs`.
2. The same rule is present in `public/_redirects` and the pull request build passes.
3. The change is merged into `origin/main`, deployed from that exact commit, and `npm run verify:live-redirects` passes.

The production guard deliberately requires exact equality with `origin/main`, not merely that main is an ancestor. This prevents two feature branches created from the same old main from overwriting one another in production. The post-deploy verifier uses HEAD requests so smoke checks do not enter the GET-only App Store click series.

## Official references

- [Workers Static Assets best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)
- [Astro on Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/)
- [Install and update Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
- [Wrangler in GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)
- [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/)
- [Preview URLs](https://developers.cloudflare.com/workers/versions-and-deployments/preview-urls/)
- [Static HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)
- [Static redirects and proxying](https://developers.cloudflare.com/workers/static-assets/redirects/)
- [HTTP Analytics with GraphQL](https://developers.cloudflare.com/analytics/graphql-api/tutorials/end-customer-analytics/)
- [Apple App Store campaign links](https://developer.apple.com/help/app-store-connect-analytics/acquisition/campaign-links)
- [Static response headers](https://developers.cloudflare.com/workers/static-assets/headers/)
- [AI Crawl Control](https://developers.cloudflare.com/ai-crawl-control/)
- [Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/)
- [Observatory](https://developers.cloudflare.com/speed/observatory/)
- [Workers testing](https://developers.cloudflare.com/workers/testing/)
