# Maverick Movie Tycoon

[Play Maverick Movie Tycoon](https://michaelmuirhead.github.io/maverick-movie-tycoon/)

Maverick Movie Tycoon is a single-player, turn-based film studio game for tablet and desktop browsers. A standard career begins in January 2025 with $25 million, a leased office and three available screenplays.

## Make your first film

1. Choose **Harbor Point**, **Second Chances** or **Black Ridge** from the Studio dashboard, or start an original screenplay under **New project**. Review the brief and create a free draft.
2. Use the project’s **Casting** tab to sign a writer, director and lead. Check their fees against your production budget. Authorize development and advance the simulation one week at a time.
3. Reserve the rental soundstage and greenlight the production when the script is complete. The production timeline follows pre-production, filming and post-production.
4. Fund a marketing campaign and schedule a theatrical opening. The Market screen shows genre demand and rival release dates.
5. Follow your film in the box-office tracker at the top of every screen. It updates each week with production cost, marketing spend, worldwide gross, the studio’s share and net profit or loss. Select a title to switch between simultaneous releases. Exhibitors and distributors take their shares before studio receipts settle two weeks later.

Cash and future commitments are separate. Select **Studio funds** or use the project's Finance controls to inspect the ledger, review credit terms and resolve overdue payments. **Career guide** is accessible from the navigation.

## Careers and saves

The browser automatically saves successful actions in IndexedDB. **Settings** includes three local career slots, manual saves, JSON export/import and new-career setup. Choose the studio name, executive, difficulty and optional world seed. Import previews the career and destination before writing. Concurrent tabs are checked for stale writes, and each slot retains its previous snapshot for recovery.

Export a career before clearing browser data or moving devices. A save is specific to the browser and site address.

## Run locally

Use Node.js 22.13 or newer in the Node 22 release line.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run preview -- --port 5173
```

The build produces a static site in `dist/`. Relative asset paths and hash navigation support deployment beneath a repository URL. React, TypeScript and Vite provide the interface. The simulation in `src/sim/` runs locally and uses integer cents and seeded outcomes.

### Browser regression tests

With the production preview running on port 5173, run `npm run test:browser` in another terminal. The browser tests play a complete seeded career, check the release ledger, exercise the save slots, reject malformed imports and test concurrent tabs. Set `BASE_URL` to check another preview or the public site. On Windows the default runner finds Chrome or Edge. You can also set `CHROME_PATH` or install Chromium with `npx playwright-core install chromium`.

CI runs the same checks in WebKit using an iPad landscape profile. To do so locally, install WebKit with `npx playwright-core install webkit` and set `BROWSER_ENGINE=webkit`.

## GitHub Pages

Select **Settings → Pages → Build and deployment → GitHub Actions** in the repository. Push to `main` to run the build and deployment workflow. Pull requests run the simulation tests, production build and browser regressions. Only the default-branch release job receives Pages write permissions.

## Included in v0.1

The seven screens cover the studio dashboard, film projects, market, talent, facilities, awards and records. The playable release includes 36 fictional talent profiles, one rentable soundstage, three rival studios, a theatrical release model, declining library income and an annual Silver Laurel award. Multiple territories share a simplified domestic/international release window.

The [game design document](docs/GAME_DESIGN.md) and its [seven visual references](docs/mockups/) describe the full roadmap. Facility construction, expanded rights and franchise management, and deeper awards campaigns belong to later milestones.
