# Maverick Movie Tycoon

## Game Design Document & Technical Development Blueprint

**Version:** 1.0 — proposed design baseline  
**Date:** December 3, 2026  
**Platform:** iPad-first web game; desktop browser supported  
**Distribution:** GitHub repository + GitHub Pages  
**Genre:** Single-player business management / film studio simulation  
**Status:** Design specification; no playable build or repository deployment yet

> Build. Produce. Release. Profit.

### Document purpose
This is the authoritative proposed design for a persistent studio-management game. It translates the seven selected screen concepts into gameplay rules, interface requirements, data contracts, implementation milestones and acceptance tests. All numbers and fictional characters in this document are tunable starting values, not claims about real-world film economics. Requirements marked **MVP** are mandatory for the first playable release; **Full game** denotes the V1.0 target, and **Later** denotes explicitly deferred features.

## Contents
1. [Vision and scope](#1-vision-and-scope)
2. [Campaign and time](#2-campaign-and-time)
3. [Core gameplay loop](#3-core-gameplay-loop)
4. [Interface and art direction](#4-interface-and-art-direction)
5. [Studio dashboard](#5-studio-dashboard)
6. [Projects and production](#6-projects-and-production)
7. [Scripts, IP and franchises](#7-scripts-ip-and-franchises)
8. [Talent and contracts](#8-talent-and-contracts)
9. [Facilities and operations](#9-facilities-and-operations)
10. [Market and rival studios](#10-market-and-rival-studios)
11. [Marketing and distribution](#11-marketing-and-distribution)
12. [Release and box office simulation](#12-release-and-box-office-simulation)
13. [Finance and business management](#13-finance-and-business-management)
14. [Awards and prestige](#14-awards-and-prestige)
15. [Records and legacy](#15-records-and-legacy)
16. [Progression, difficulty and events](#16-progression-difficulty-and-events)
17. [Data and simulation architecture](#17-data-and-simulation-architecture)
18. [GitHub Pages deployment and saves](#18-github-pages-deployment-and-saves)
19. [Development roadmap and backlog](#19-development-roadmap-and-backlog)
20. [Testing and balancing](#20-testing-and-balancing)
21. [First playable scenario and decisions](#21-first-playable-scenario-and-decisions)

## 1. Vision and scope

### 1.1 Player fantasy
The player is the founder, owner and chief executive of Maverick Pictures, an independent movie studio that can grow into a global entertainment powerhouse. The player controls what gets made, who makes it, how it is financed, when and where it is released, and how profits are reinvested. The drama comes from competing priorities: bankable talent vs. cost, blockbuster scale vs. solvency, quality vs. deadlines, artistic prestige vs. commercial performance. No dexterity minigames are required.

### 1.2 Design pillars
- **Executive agency:** Every major financial or creative decision belongs to the player. Staff may advise, but do not spend money without a standing policy or explicit authorization.
- **Causal simulation:** Choices change outcomes through explainable mechanics; a high budget does not guarantee a hit. Forecasts communicate uncertainty rather than revealing future results.
- **Living industry:** Rival studios, talent careers, seasonal demand, competing releases, audience tastes and awards evolve independently of Maverick.
- **Meaningful legacy:** Every released film has a permanent historical record, cast, budget, reviews, box office, and eventual library revenue. Success creates future opportunities.
- **Touch-first polish:** The interface looks like the selected cinematic mockups but uses actual responsive HTML controls, not an image of a dashboard.

### 1.3 Product boundaries
| MVP / V0.1–0.3 | Full game / V1.0 | Later, not promised |
|---|---|---|
| One studio; one modern start year; weekly turns; original scripts; casting; production; basic campaign; theatrical release; finance; saves | Multi-project slate, rivals, IP/franchises, deeper contracts, facility ownership, international windows, awards, career history, difficulty and events | Historical starts, television series, owned streaming platform, acquisitions, online multiplayer, cloud sync, native iPad application |

All primary navigation pages exist as functional screens by V0.3; early versions may use smaller data sets and feature subsets. No paid currency, ads, mandatory logins or external AI API calls. The ticket counter seen in mockups becomes **Development Points (DP)**, an earned progression resource, not a microtransaction currency.

## 2. Campaign and time

### 2.1 New game setup
| Setting | Proposed default | Options / notes |
|---|---|---|
| Studio name | Maverick Pictures | Rename at creation; title remains Maverick Movie Tycoon |
| Executive | Custom name | Cosmetic; no player identity requirement |
| Headquarters | Los Angeles | Fictionalized industry; region has no effect until expansion |
| Start | January 2025, week 1 | Modern campaign; historical mode deferred |
| Difficulty | Standard | Relaxed, Standard, Executive; Sandbox |
| Starting cash | $25M | $40M Relaxed; $15M Executive; $250M Sandbox |
| Reputation / prestige | 20 / 10 of 100 | Reputation = reliability/commercial confidence; prestige = artistic standing |
| Initial studio | Level 1; leased office | One active filming slot via rented facility, one development slot initially |
| Initial debt / DP | $0 / 0 | No forced tutorials or purchases |
| World seed | Generated or entered | Repeatable industry; save seed and random counters |

Modes: **Career** (finite resources, optional insolvency recovery); **Sandbox** (larger cash, adjustable difficulty and optional unlimited play, records tagged as sandbox); **Challenge** (Full game: scenario rules such as three profitable films in two years). Campaign has no compulsory end date; annual reviews and optional milestones give direction. Campaigns can run 50+ simulated years; decade-long saves should remain playable.

### 2.2 Turn structure
One turn = seven days. The calendar uses 52 simulation weeks per year, grouped 13 per quarter. Dates shown as week start or fictional 52-week calendar labels, with no leap-day handling required. Keep year/week authoritative, use absolute integer `weekIndex` internally. No real-time waiting. Advance 1 week by default; Full game offers advance 4 weeks or until next decision, stopping on any mandatory decision, cash emergency, release or award ceremony. No offline progress.

**Weekly processing order (deterministic):** validate player commitments; increment week; settle due invoices and receipts; age contracts/resolve availability; update demand and rival plans; process construction and production work; queue events/decisions; finish stages and eligible scheduled releases; calculate theatrical and library receipts (opening weekend is included in first release week); process awards if scheduled; update monthly/quarterly reports and reputation; append history; persist save. Within a phase, sort stable entity IDs. A blocking decision prevents further time advances but does not undo the completed week. Failed validation never partially mutates the state.

## 3. Core gameplay loop

1. **Research:** Inspect demand, competition, upcoming holidays and script opportunities.
2. **Develop:** Choose original premise or license IP; set genre, audience, scope, script and budget.
3. **Greenlight:** Hire director, writers and cast; reserve production capacity; confirm financing and milestones.
4. **Produce:** Advance time, resolve events, manage spend, adjust quality/schedule and finish the movie.
5. **Market:** Choose campaign spend, release strategy, date, regions and distribution partner.
6. **Release:** Observe opening weekend, reviews, audience response, weekly legs and competitor impact.
7. **Reinvest:** Collect studio receipts, repay debt, acquire facilities and build talent relationships.
8. **Build legacy:** Campaign for awards, exploit library rights, develop sequels and chase records.

The minimum satisfying play session is 10–20 minutes. One complete film should take roughly 25–40 weekly advances for a low/mid-budget production; a mature slate can have several titles at distinct stages. Player actions do not advance time unless explicitly labeled. Every confirmed action shows immediate feedback, updated forecast, financial impact and a history entry. Destructive actions require confirmation; no hidden irreversible charges.

## 4. Interface and art direction

### 4.1 Visual specification
The user-selected Studio/Projects/Market/Talent/Facilities references define the canonical theme. Awards and Records use the same navy/violet styling even though their concept renders switched to green; the sports Records render is rejected. Mockup money, titles, dates, cast, and achievement counts are illustrative late-game content, not new-game defaults and not required to be internally consistent.

| Token | Value / behavior |
|---|---|
| Background | `#0B1020` deep navy; studio-at-dusk header art |
| Sidebar / panel | `#10182A` / `#18243A`, border `#33415A` |
| Primary | `#7954EF`, gradient `#5440CD` → `#9878FF` |
| Secondary | `#57C6F5` cyan for active production; `#45DBA0` positive |
| Warning / danger | `#F5C66A` / `#F36F78`; pair with icon and text |
| Text | `#F3F5FB` primary; `#AAB5CB` secondary |
| Typography | System sans (SF on Apple devices); 14–16 px body, 18–24 section, 28–34 page title |
| Cards | 12–16 px radius, subtle border; glow only for active/primary control |
| Spacing | 8 px base grid; 16–24 px gutters; minimum 44×44 CSS px touch targets |

The game uses film posters, talent headshots and studio artwork as thumbnails, not as embedded text. Use licensed or generated fictional assets, no real actor likenesses required. Provide CSS gradients/initials as fallbacks. No fake device bezel in the actual application. Background artwork is decorative and must not obscure text. Use high contrast, accessible names, semantic tables, keyboard focus, reduced-motion preference, and charts with numerical equivalents. Avoid hover-only interactions. Use safe-area insets, sticky shell and bottom drawers; portrait iPad shows a compact navigation rail and stacked cards.

### 4.2 Global application shell
- **Top bar:** logo; date/week; studio level; available cash; DP; settings; notifications; advance-week button (global and clearly separated from actions). Cash means actual bank balance, not cumulative box office. A separate available-to-commit number deducts reserved commitments.
- **Sidebar:** Studio, Projects, Market, Talent, Facilities, Awards, Records. Finance, calendar, inbox and settings are reachable from Studio/top bar. Active nav uses purple. Preserve scroll and selected subtab where practical.
- **Global overlays:** event inbox, confirm purchase/contract, release report, filter sheet, cash warning, save status. Modal focus returns to trigger. Blocking events show a clear resolution action.
- **Layout:** landscape primary at 1024×768 and larger CSS viewports; 768px portrait secondary; desktop wide. Do not freeze UI to mockup dimensions. Tables scroll within their card, not the whole page horizontally. Navigation does not advance the simulation.
- **Data states:** loading, empty, insufficient funds, unavailable talent, locked facility, save error and overdue decision must be explicit. Placeholder screenshots are never the live game UI.

## 5. Studio dashboard

![Studio reference](mockups/studio.jpg)

*Concept reference: selected navy/purple iPad screen; adapt the current-project view into an executive overview when multiple films exist.*

The Studio screen is the daily command center. It presents the studio-wide position and the most important current decisions rather than duplicating the project detail page.

| Panel | Data | Touch action |
|---|---|---|
| Executive snapshot | Cash, reserved commitments, revenue YTD, net operating result, reputation, prestige | Open Finance / reputation detail |
| Active productions | Title, poster, phase, progress, remaining cost, schedule risk | Open project detail; create project |
| Production pipeline | Stage counts and upcoming transitions | Filter slate by stage |
| Market analytics | Leading genres, competition, upcoming releases | Open Market |
| Upcoming calendar | Releases, contracts, invoices, awards, construction | Open calendar; filter event type |
| Inbox / priorities | Decision-required events, facility issues, market changes | Resolve or snooze nonblocking notice |
| Weekly briefing | Cash flow, recent results, major changes | Open weekly report |

MVP: active films, cash and commitments, market snapshot, calendar and advance control. Full game: customizable widgets, yearly objectives, assistant recommendations and expanded reports. Recommendations are explanations, not commands; the player may ignore them.

## 6. Projects and production

![Project reference](mockups/projects.jpg)

### 6.1 Slate view and project creation
Projects opens the slate: Active, Development, Released, Shelved, All. Search/filter genre, phase, budget, release year. A prominent **New Project** opens a wizard: title & concept → genre/subgenre, target audience and rating → script source → scope/budget → draft confirmation. Drafts cost nothing; development spending begins only on confirmation. User can rename before release. Release locks title and creative metadata, while later financial totals keep accumulating.

Each project detail retains poster, title, progress, planned release, estimated total investment, forecast range and tabs: Overview, Production, Casting, Marketing, Finance. Full game adds Distribution and Rights. Timeline includes completed phases, current progress, estimated finish and blockers. Schedule/forecast changes are recalculated immediately.

### 6.2 State machine
| Phase | Entry requirement | Work / duration (base) | Exit gate |
|---|---|---|---|
| Draft | New title | None | Confirm development |
| Development | Script source and budget | 4–12 weeks | Script commissioned or acquired and complete |
| Pre-production | Greenlight, financing, script | 4–8 weeks | Director, lead, required crew, dates, stage reservations |
| Filming | Cast available, facility and funding | 8–20 weeks | Photography 100%, no blocking event |
| Post-production | Filming complete | 4–12 weeks | Edit, sound and VFX complete |
| Ready / release prep | Locked cut; classification, contract | 1+ weeks | Campaign/release plan confirmed, date reached |
| Released | Completed cut and release | 6–16 theatrical weeks | Close theatrical run |
| Catalog | Run closed | Recurring tail income | Remains in library |
| Shelved / canceled | Player action or insolvency | No production work | Resume if resources/rights valid, or permanently abandon |

Marketing is a parallel track that can begin in pre-production. Display it alongside the production pipeline, not as a substitute for editing or release. Canceling before release forfeits sunk spend, applies contract termination fees, releases unused capacity and preserves history. Shelved projects have no progress but may incur carrying costs and contract expiration.

### 6.3 Budget and quality choices
The scope presets: Micro ($1–3M), Indie ($3–10M), Mid ($10–40M), Major ($40–120M), Tentpole ($120–250M+). Values are guideline production budgets, excluding marketing. Allocate production budget among script/development, talent, physical production, post/VFX and contingency. Marketing and financing costs are separate; always display combined investment. For MVP, a project may select preset category allocations, with an advanced adjustable version later. Allocation changes cannot reduce already spent amounts or signed commitments. If over budget, confirm a revised total or cut remaining scope.

Example indie budget: $0.6M script, $2.4M talent, $3.0M physical production, $1.2M post, $0.8M contingency = $8.0M. Marketing = $2.0M, separate. Talent fees are charged from talent allocation, never added twice. Contingency is reserved, not spent automatically.

Work is tracked in `workUnitsRemaining` per stage. Each paid week delivers `baseWork * efficiency * staffingFactor * eventFactor`; clamp progress 0–100%. Required headroom and capacity are reserved by week. A stage may wait for a free slot, or player may rent at a premium. Estimated finish is calculated from remaining work and current efficiency, not a fixed cosmetic progress bar.

### 6.4 Creative and operational decisions
- Script rewrite: spend more, extend development, improve script subject to writer skill and diminishing returns.
- Replace talent: pay applicable termination costs, reschedule, change chemistry; no double-booking.
- Expedite: raise weekly cost and lower safety/quality margin; limited to 20% work boost; cannot bypass contractual or stage gates.
- Reshoot: after principal photography, pay cost and add work; possible quality improvement based on actual weak component.
- Post choices: prioritize editing, sound or VFX within budget. Test screenings reveal coarse reception ranges, not guaranteed scores.
- Delay release: changes competition, campaign decay and carrying cost. Once released, date and score cannot be reset.

### 6.5 Progress visibility
Show planned vs. actual spend, committed remaining, current milestone and confidence; forecast updates should list top 3 drivers, e.g., strong genre demand, crowded release window, limited marketing. Quality estimates during development use ranges. Final critic/audience scores are locked at release, except optional later re-release editions (deferred). No unlimited free rewrites or rerolling a turn by refreshing.

## 7. Scripts, IP and franchises

MVP script opportunities are generated from fictional title templates, genre/theme pairings and a hidden base script quality. Player can commission an original with a writer or purchase an available script; both paths incur development spend. Player-created titles and loglines are allowed, but typed text is cosmetic unless structured genre/theme options change. No language-model service required.

Full game rights types: original owned, licensed adaptation, optioned script, sequel rights, distribution-only acquisition. Each right records owner, cost, expiry, territory, permitted media, sequel eligibility and royalty terms. A film may only enter production if required rights extend through production and intended release. Expired options must be renewed or canceled. Rights are not equivalent to talent contracts.

| Mechanic | Rule |
|---|---|
| Original IP | Studio retains ownership unless negotiated financing/distribution terms grant a share |
| Adaptation | Upfront option/license; royalty on defined studio receipts; may have fan awareness bonus |
| Sequel | Requires owned/licensed sequel rights; inherits franchise awareness, prior audience satisfaction and fatigue |
| Reboot | Later full-game option after cooling-off period; new cast allowed, some brand value lost |
| Franchise fatigue | Each release within 104 weeks adds fatigue; fades over time; quality and novelty offset it |

Franchise history stores all related movies in release order, cumulative studio profit and audience goodwill. No automatic assumption that a sequel is profitable. Content library is fictional and extensible with local JSON catalogs.

## 8. Talent and contracts

![Talent reference](mockups/talent.jpg)

### 8.1 Talent directory
Actors, Directors, Writers, Producers and Crew. Left list with search, sort and filters (role, price, availability, genre fit, star power); right detail panel with headshot, biography, role-specific attributes, compensation, calendar, filmography, awards, relationship and **Negotiate / Hire**. MVP actors/directors/writers have individual cards; producers and crew may start as pooled role options, individual profiles by V1.0. All names fictional.

| Attribute (0–100) | Effect |
|---|---|
| Craft | Improves relevant quality component; actor performance, direction, writing, editing |
| Star power | Drives opening awareness and commercial interest, not automatic quality |
| Reliability | Reduces schedule risks and missed work; career history changes it slowly |
| Genre fit | Per-genre score; affects performance and audience expectations |
| Critical appeal | Helps critic-oriented reception; awards remain competitive |
| Relationship | Studio-specific trust; improves willingness, price and negotiation, not competence |

Other fields: age band, career phase, agent, current booking, salary expectation, preferred genres, career credits and awards. Career development occurs on completed projects; success/failure modifies popularity gradually. Full game includes newcomers, veterans, retirements and rival hires. Never require real actor names or copyrighted portrait assets.

### 8.2 Contracts and negotiation
MVP fixed fee per film with 20% signing deposit, 60% in equal filming installments, 20% on completion (writers use milestones). Full game adds multi-picture deals, option extensions, performance bonuses and backend participation. Every contract defines `talentId`, `projectId`, role, start/end weeks, guaranteed fee, payment schedule, participation basis, exclusivity, cancellation terms, status. The guaranteed fee becomes a commitment at signing, not an immediate full cash debit. Reservations cover prep and filming; directors may also reserve post weeks. Double-booking is rejected; moving dates rechecks all bookings and may require renegotiation.

Initial asking salary formula: role base fee × (0.5 + starPower/50) × demand multiplier × prestige/relationship adjustment, bounded by catalog min/max. MVP displays a fixed quoted fee; Full game adds at most three offer rounds and a transparent acceptance likelihood based on compensation, genre fit, role, relationship and schedule. A rejected offer has a cooldown. No random rejection after an accepted contract.

Backend participation is a percentage of project studio receipts after a defined recoupment threshold, not worldwide ticket gross, unless a contract explicitly specifies another basis. Accrue only the incremental amount above previously paid participation. Termination charges and dates are previewed before confirmation. Contract and financial views must reconcile.

## 9. Facilities and operations

![Facilities reference](mockups/facilities.jpg)

### 9.1 Campus and capacity
Facilities page: Overview, Build, Upgrade, Maintenance, Expansion. Campus illustration has tappable facility pins and a list alternative. Selecting a facility shows level, condition, project bookings, throughput, weekly cost, construction time and upgrade benefits. The illustration is decorative in MVP; the scheduling data and list are functional. No 3D building engine needed.

| Facility (example L1) | Build cost | Build time | Weekly overhead | Benefit |
|---|---:|---:|---:|---|
| Production office | $1M | 4 wk | $15k | +1 concurrent development slot |
| Soundstage | $5M | 10 wk | $35k | +1 filming slot; avoids rental fee |
| Post-production suite | $2.5M | 6 wk | $25k | +1 post slot, modest efficiency |
| Backlot | $3M | 8 wk | $20k | Lower applicable physical production costs |
| Workshop / props | $1.5M | 6 wk | $12k | Lower applicable set costs |
| VFX lab | $8M | 12 wk | $60k | More VFX capacity/quality potential |
| Studio services | $2M | 6 wk | $20k | Reliability and equipment benefits |

Initial leased office costs $25k/week, rental stage $80k/week when booked, rental post $35k/week when booked. Rentals are project expenses and cannot also be charged as owned-facility operating costs. Facility build cost paid 30% upfront, 60% across construction, 10% on completion. New capacity starts only when construction completes. Levels 1–5, proposed next-level cost = baseCost × 0.65 × 1.6^(level−1), upgrade duration increases 2 weeks per current level. Cap speed/quality bonuses; cumulative speed max +35%, quality +8 points per component. Upgrades reserve capacity if facility is closed; show affected productions.

Condition declines with usage, e.g., 0.5 points per occupied week; maintenance restores condition and may briefly reduce availability. Below 60 condition reduces efficiency; below 30 triggers required repair before new bookings. Utilization = booked available unit-weeks / total available unit-weeks (next 13 weeks). Never exceed capacity; permit external rental as explicit alternative. Full game includes expansion plots, land cost, facility sale and leases. Construction and operations report to Finance.

## 10. Market and rival studios

![Market reference](mockups/market.jpg)

### 10.1 Screen and information model
Tabs: Market Overview, Genre Demand, Audience, Competition, Windows & Deals. Industry snapshot: period box office, streaming/licensing proxy, market growth. Genre trends, 8-quarter chart, regional preferences, concept opportunities, upcoming competing releases and current box-office chart. All figures are simulated, clearly labeled; no real-world market feed.

Audience segments: family, teen/young adult, adult mainstream, prestige/adult, genre enthusiast. Regions: North America, Europe, Asia-Pacific, Latin America, other. Genre demand indices 0–100; base genres action, adventure, sci-fi, drama, comedy, thriller, horror, romance, animation, fantasy, historical and documentary. Subgenres/themes in catalog add fit, not a new standalone market index.

Each quarter update genre demand: `next = clamp(0,100, 0.72*current + 0.28*baseline + seasonal + trendShock - saturation)`; seasonal ∈ [-6,6], trendShock seeded ∈ [-4,4], saturation = clamp(0,8,recentSameGenreReleases - targetVolume). Baselines seeded per campaign. Weekly updates are smaller visible drift derived from quarterly state; no recalculation when merely viewing UI. Demand influences opening but cannot replace quality. Recent releases and major successes may create imitation cycles.

### 10.2 Competition
Full game launches with 8 fictional rival studios (e.g., Orion Pictures, Crown Entertainment, Summit Motion, Silverline, Meridian, Blue Harbor, Aurora Studios, Westgate). Each has cash, reputation, prestige, annual budget, strategy, genre preferences, development queue, release schedule, library and market share. MVP has 3 lightweight rivals with scheduled releases and simplified finances; V1.0 rivals use common release scoring and budget accounting rules.

Rival decisions once per quarter: select demand/strategy fit, choose scope constrained by cash, sign available talent or simulated pool, schedule release, update cash from receipts. No hidden knowledge of player future choices. Rivals may delay to avoid congestion and grow or contract with performance. All releases have persistent records; the same actors cannot be contracted simultaneously across player and rival projects when individual bookings are modeled.

Competition score for a film: weighted sum of same-week and prior/next-week overlapping audience releases; rival release weight = awareness × audience overlap × date decay. Convert to `competitionFactor = clamp(0.55,1.0,1/(1+0.18*score))`; score is normalized rival-release units, not raw dollars. Show low/medium/high with reasons and upcoming date alternatives. User can counterprogram rather than always choosing the quietest week.

## 11. Marketing and distribution

### 11.1 Campaigns
Within each project, set target audience, marketing total, channel allocation and launch window. MVP simple campaign levels; Full game trailers, digital, TV, theatrical ads, premieres, press tour, social, outdoor, international localization, awards publicity. Channel reach depends on audience and region; repeated spending has diminishing returns. Campaign awareness ranges 0–100 and decays if release is delayed; preserve remaining budget and already paid costs. Trailer/test screening events reveal audience interest with uncertainty.

Proposed awareness calculation per campaign week: `awarenessGain = (100 - awareness)*0.12*channelFit*(1 - exp(-weeklySpend/referenceSpend))`, plus publicity events. Baseline awareness = 10 + 0.25 × castStarPower + franchiseAwareness bonus (cap 75 before marketing); reference spend scales with market and release scope. Awareness decays 2% per week without active campaign before release. Hype is separate: interest/intent derived from awareness, genre fit, trailer reception and fatigue. Neither creates money directly.

### 11.2 Release strategy
| Strategy | Requirements / effects |
|---|---|
| Limited theatrical | Lower cost, lower screen cap, may expand if per-screen performance strong |
| Wide theatrical | Higher campaign and distribution costs; higher initial audience reach |
| Premium/IMAX | Requires compatible production and deal; raises ticket price and costs; Full game |
| Streaming-first license | Negotiated flat fee and possible bonus; no theatrical gross unless hybrid deal; Full game |
| Hybrid / staggered international | Territory-specific start and window; rights and availability checks; Full game |

MVP uses North American and aggregate international theatrical gross (domestic 45% / international 55% audience pool baseline) and one distributor contract; Full game splits by region. Terms show screen limit, studio share of exhibitor-adjusted receipts, minimum guarantee, fees, recoupment, windows and exclusivity. Default simple deal uses 50% domestic ticket gross and 40% international, then 10% distributor fee on the resulting rentals. Independent studio can accept a less favorable deal for wider reach. Avoid double-deducting distributor fees when using net split terms.

Release calendar includes week, competitor slate, holiday modifier, campaign timing and forecast. A film cannot release without ready status, valid rights and confirmed distribution. Release scheduled in an already processed week is rejected. Delay previews changed campaign cost and awareness.

## 12. Release and box office simulation

### 12.1 Design objectives
Results are deterministic for a given seed and decision history, noisy enough to surprise, and comprehensible through post-release analysis. A movie's total public box office is **not** studio revenue. Forecasts must use available information and not peek at hidden release noise. The simulator calculates tickets and receipts once per title/territory/week and stores those entries for audit.

### 12.2 Quality and reception (starter equations)
Normalize component scores to 0–100; use bounded modifiers rather than adding raw budget dollars. `clamp(lo,hi,x)` confines x to range. All random draws are from independent seeded entity/week keys, never the UI.

- Script score = base script quality + rewrite improvement + writer fit modifier, capped at 100.
- Direction = director craft × 0.7 + genre fit × 0.3; performance = weighted cast craft/fit (lead 50%, supporting 50%).
- Technical quality = weighted post, sound, physical production and VFX scores, each based on adequacy against target scope, crew craft, and facility effects. Budget adequacy saturates at target allocation; surplus yields at most modest improvement.
- `quality = clamp(0,100, .30*script + .25*direction + .20*performance + .25*technical - unresolvedRiskPenalty)`; penalty bounded 0–15.
- `critic = clamp(0,100, .85*quality + .15*criticalAppeal + seededNoise[-7,7])`.
- `audience = clamp(0,100, .65*quality + .20*genreFit + .15*expectationMatch + seededNoise[-7,7])`.
- Quality and reviews affect reputation, awards and word of mouth. Star power and marketing predominantly drive awareness/opening. No score can be NaN or exceed 100.

### 12.3 Tickets and weekly gross
For each territory, compute opening admissions from market size, release reach, awareness, demand, season and competition:

```
addressableOpeningTickets = regionWeeklyAdmissions * reachShare
interest = clamp(0.05, 0.95, 0.15 + 0.40*awareness/100
                    + 0.25*demand/100 + 0.10*genreFit/100)
openingTickets = min(screenCapacity, round(addressableOpeningTickets
                  * interest * seasonalFactor * competitionFactor * openingNoise))
openingGross = openingTickets * averageTicketPrice
week1Tickets = min(screenCapacity, round(openingTickets * 1.55))
week1Gross = week1Tickets * averageTicketPrice
```

`screenCapacity` in this simplified model is weekly ticket capacity and caps both opening weekend and full-week admissions; Full game may model distinct weekend capacity. Example calibration inputs: North America 18M weekly admissions; rest of world 35M; wide reachShare 0.18–0.35 depending on deal; limited reach 0.01–0.06; average prices $12 and $8 respectively. Seasonal factor 0.75–1.30, noise 0.85–1.15. For future weeks `retention = clamp(0.25,0.78,0.40 + 0.004*(audience-50) + wordOfMouthBonus - crowdingPenalty)`; wordOfMouthBonus ≤ 0.08, crowding penalty ≤ 0.15. `tickets[w] = min(currentWeekScreenCapacity, round(tickets[w-1]*retention))`; a limited expansion may raise capacity and increase tickets once if distributor approves. Close territory after 6 weeks if weekly gross falls below 2% of week-one gross, or at 16 weeks maximum. Other films reduce available regional market capacity; when simultaneous films exceed the aggregate market pool, scale all ticket allocations proportionally using deterministic rounding and cap totals. Opening weekend is a subset of week one, never an extra gross entry; if scaled, scale weekend gross proportionally as well.

### 12.4 Receipts and downstream income
- Gross = tickets × price. Exhibitor-adjusted rentals = domestic gross × 0.50 + international gross × 0.40 in standard deal.
- Distributor fee = rentals × 0.10; studio theatrical receipts = rentals − fee, less any separately specified recoupable expense. Theatrical cash settles 2 weeks after earned; gross and receivable recognized at sale.
- Full game: physical/digital sales, PVOD and streaming licenses start after contract windows; model as scheduled fees or decay curves, not unlimited repeated sales. Library license deals have start/end dates, exclusivity, fixed receipts and territory. MVP uses a simple 12-quarter declining library income stream after theatrical close (initial quarterly receipts 2% of lifetime theatrical studio receipts, decay ×0.70), capped and paid once per quarter. Streaming-first titles skip this baseline unless their deal explicitly allows other rights.
- Forecast shows low/base/high estimates generated with plausible inputs and noise range; after launch update remaining gross based on actual performance. Show break-even at studio revenue level, not gross. All costs and rights royalties reconcile to the finance ledger.

### 12.5 Worked unit-economics example
| Line | Amount |
|---|---:|
| Domestic theatrical gross | $30.0M |
| International theatrical gross | $40.0M |
| Worldwide public box office | $70.0M |
| Domestic rentals (50%) | $15.0M |
| International rentals (40%) | $16.0M |
| Distributor fee (10% of $31M) | ($3.1M) |
| Studio theatrical receipts | $27.9M |
| Ancillary studio receipts | $4.0M |
| Production cost | ($18.0M) |
| Marketing cost | ($6.0M) |
| Other project costs / participations | ($1.0M) |
| Project profit before studio overhead/tax | $6.9M |

Total investment $25.0M; ROI = 27.6%. Example assumes all costs are project-specific, ancillary receipts are net, and no unpaid receivables affect the profit calculation. Break-even gross with 45% domestic/55% international mix, no ancillary income, and the standard fee = $25M/(0.9*(0.45*0.50+0.55*0.40)) ≈ $62.42M. Actual mix/terms vary. Release report shows opening weekend, cumulative gross, receipts due, reviews, rank, audience segments, revenue waterfall, profit/ROI and drivers.

## 13. Finance and business management

### 13.1 Financial model
Finance is accessible from the top-bar cash display and Studio. Tabs: Overview, Cash Flow, Projects, Commitments, Debt, Assets, Reports. Every money movement has an immutable journal ID and linked source (project, facility, contract, financing or overhead), date, amount in integer cents, category and description. Accounting is a simplified management ledger, not real corporate GAAP or tax compliance.

- Cash = initial funding + cash receipts − cash payments. No unexplained money creation. Outstanding receivables and future obligations are separate.
- Project contribution/profit = earned net studio receipts − incurred direct project costs, including participation and contract expenses. Budget alone is not an expense; unspent contingency is not a loss.
- Studio operating result = total project contribution − overhead − interest − depreciation (Full game). Loan principal repayment is cash flow, not operating expense; facility purchases are capital expenditures, not double-counted in project budgets.
- Commitments reserve future spending; available-to-commit = cash − unpaid guaranteed commitments − optional reserve floor. MVP greenlighting requires covering uncommitted estimated production and planned marketing or a confirmed funding facility; warn for less than 13 weeks of overhead.
- Revenue recognition occurs when earned; cash settlement can be later. Report both accrual project profit and net cash movement. Gross ticket sales stay in the box-office ledger, outside studio earnings.

### 13.2 Financing and solvency
MVP: self-fund projects, optional bank loan and controlled emergency recovery. Loan example: $5M, 8% simple annual interest on outstanding balance, 104-week term, equal weekly principal, interest = outstanding principal × annual rate/52. Underwriting uses cash, prior profits, debt load and reputation. Standard max debt = 50% of conservative studio asset value plus approved cash-flow capacity, configured as a design variable; new studios have a starter facility cap of $3M. Debt cannot be created solely to evade a cash check. Confirm fees, interest schedule, collateral and payment amounts before draw.

Full game: co-financing, minimum guarantees, production incentives, equity investors and revenue sharing. Co-financing terms identify contribution amounts, cash dates, recoup priority, retained rights and sharing basis. Never count outside funds as film revenue. Insurance premiums reduce eligible loss events, subject to deductible and cap. Simplified taxes optional in Full game; default MVP tax = disabled and report labeled pre-tax.

Cash shortfalls are explicit. If a mandatory payment exceeds available cash, record unpaid liability, set the studio in distress, stop discretionary spending and queue a required action: draw eligible credit, defer/renegotiate (with fees), sell eligible assets, cancel/shelve work or restructure. Cash never silently goes negative; on unresolved obligations, career mode may end after 4 weeks of recovery opportunities (player may choose to continue sandbox with records flagged). Preserve the final save and export option.

### 13.3 Reports and valuation
Weekly report shows opening cash, receipts, payments, closing cash and unpaid obligations. Monthly (every 4 weeks, with final quarter reconciliation) and quarterly dashboards aggregate earned receipts and incurred costs; annual report every 52 weeks. Calendar dates and period boundaries use the same week index. Studio valuation is an estimate, separate from cash: cash + conservative facility resale + library value (discounted expected future net receipts) + capped operating franchise premium − debt − outstanding liabilities. Use no negative asset values. Display formula and inputs. Profitability, liquidity, leverage, project ROI and utilization are visible; annual totals are derived from records, not editable counters.

## 14. Awards and prestige

![Awards reference](mockups/awards.jpg)

*Layout reference only: replace green selection/glow with canonical purple, retaining gold trophies and laurel imagery.*

### 14.1 Awards hub
Tabs: Overview, Season, Nominations, Winners, History, Hall of Fame. Show trophy counts, nominated films, next ceremony, prestige, eligible projects, campaign choices and past category winners. MVP can have one annual fictional award ceremony; V1.0 adds multiple organizations with different voting preferences (Maverick universe equivalents of academy, critics, guild and festival awards). Fictional award names by default; use real names or marks only after an explicit licensing/content decision.

Default categories: Best Picture, Director, Lead Actor, Lead Actress (or inclusive lead performance category setting), Supporting Performance, Screenplay, Cinematography, Editing, Original Score, Sound, Visual Effects, Animation. For each category, define required credits and eligible film type. No award nomination for unreleased work. Ceremony at week 9 recognizes prior simulation year's eligible releases; nominations week 5, campaign window weeks 1–4. Late releases from prior year qualify based on release date. Streaming eligibility is rule-dependent by award organization. Rival films compete even if player has no eligible movies.

### 14.2 Scoring and campaigns
For Best Picture, example `merit = .50*critic + .30*quality + .10*industryPrestige + .10*audience`; acting/directing/writing categories substitute relevant component score. Add awards campaign bonus capped at 5 points (diminishing returns) and seeded jury noise in [-6,6]. Select top 5 unique eligible candidates per category or fewer if fewer qualify; winner is top scored nominee, tie break by stable ID. Categories with zero candidates are skipped. Scores generated once at nomination/winner phases; cannot reroll by loading. Awards spend has no direct guaranteed win. Costs are project expenses if assigned to a movie; prestige gains bounded per season (e.g., +2 nomination, +5 win, maximum +15 total), gradually decay if studio remains inactive. Winners retain permanent history and talent career credit. Prestige improves future talent access and selected license offers; commercial reputation is a separate score.

## 15. Records and legacy

![Records reference](mockups/records.jpg)

*Corrected film-specific Records concept; recolor green accents to canonical purple. The earlier sports dashboard is not part of the design.*

Tabs: All-Time, Box Office, Talent, Studio, Awards, Library. Filters: player/rival, year/decade, genre, territory, release strategy. Provide sortable ranked table with clickable poster, film detail, historical year and metric definitions. No mixing gross and profit in a single leaderboard. Include both nominal and, if economic inflation is introduced, inflation-adjusted monetary records; MVP uses fixed nominal dollars only. Always specify period and scope.

| Record | Definition |
|---|---|
| Highest-grossing film | Sum public ticket gross, all territories, lifetime to date |
| Biggest opening | Actual opening weekend gross, not first full week |
| Most profitable film | Highest net project contribution, before studio overhead/tax |
| Best ROI | Project profit / total incurred project costs; minimum cost threshold $1M and closed run to prevent tiny-project distortions |
| Most profitable year | Highest annual studio operating result |
| Top talent | Lifetime credited film gross, one film counted once per person; filter player or industry |
| Most awarded film | Count of actual wins, nominations separately |
| Longest hit streak | Consecutive player releases with positive final theatrical-plus-realized-ancillary contribution at run close snapshot |
| Library value | Estimated remaining net rights cash flow, not accumulated gross |

A record-breaker notification occurs only when a new qualifying value surpasses the stored record; avoid duplicate notices when loading or when no qualifying change. Ongoing runs may hold provisional gross records; final ROI requires closed run. Ties use earliest achieved date, then stable ID. Store record history, but rebuild rankings from canonical release and award data. Save migration may rebuild derived record indexes. Career mode, difficulty changes and sandbox cheats must be visibly tagged in record metadata. Full game includes yearbooks, studio anniversaries, executive milestones and a browsable filmography.

## 16. Progression, difficulty and events

### 16.1 Studio levels and development points
Level is a progression measure, not cash. Earn XP on completed films (+100), profitable theatrical close (+50), awards (+20 each, capped +100/year), completed facility milestone (+30), first achievements (+50 once). Earn 1 DP per 100 cumulative XP plus one per level-up; use DP on permanent research unlocks, not cash or repeatable production boosts. Store unique reward IDs to prevent repeated payouts. Level thresholds are cumulative: L1=0, L2=150, L3=350, L4=600, L5=900, then +350 increasing by 50 per subsequent level up to L20; level cannot fall. Unlocks also require money/facility readiness; no artificial lock on browsing talent or basic filmmaking.

| Milestone | Intended access |
|---|---|
| L1–2 Independent | Original films, leased production, basic campaigns, loans |
| L3–4 Established | Multiple slate slots, facility purchase, wider deals, script options |
| L5–7 Major | Premium production, multi-picture talent contracts, regional distribution |
| L8–12 Global | VFX campus, international partners, complex IP and franchises |
| L13–20 Legacy | Large studio portfolio, prestige research, advanced library strategy |

Research tree (Full game): Development (script analytics), Production (scheduling, safety), Marketing (audience research), Distribution (deal access), Operations (maintenance). Each node costs 1–5 DP, prerequisites acyclic, effect visible and capped. No unlock that trivializes core economics. Early MVP uses XP and levels, with DP saved but spendable nodes introduced in V0.4.

### 16.2 Difficulty knobs
| Factor | Relaxed | Standard | Executive | Sandbox |
|---|---:|---:|---:|---:|
| Starting cash | $40M | $25M | $15M | $250M |
| Cost multiplier (unsigned estimates only) | 0.85 | 1.00 | 1.15 | 1.00 adjustable |
| Rival pressure | 0.75 | 1.00 | 1.25 | Adjustable |
| Negative event probability multiplier | 0.65 | 1.00 | 1.35 | Adjustable |
| Forecast interval | Narrower | Normal | Wider | Normal |
| Insolvency | Extended recovery | Standard | Shorter recovery | Optional |

Do not retroactively alter signed contracts or past outcomes when difficulty changes. Tag campaign and record history. No artificial catch-up penalties for successful players; scaling overhead, rival investment and limited audience pools create natural challenge.

### 16.3 Event engine
A weekly event roll per eligible production has baseline 5% chance (modified by scope, reliability, condition and difficulty; capped 20%). At most one blocking project event per film/week; use cooldowns and eligibility. Minor informational events do not halt time. Mandatory event includes options, cash/schedule/quality effects and consequences; no time advances while unresolved. Some outcomes are probabilistic and explicitly shown before selection. Favor meaningful tradeoffs over arbitrary punishment.

| Event | Example options |
|---|---|
| Weather delay | Wait 1 week; pay for indoor relocation; reschedule affected scenes |
| Talent conflict | Negotiate schedule; substitute cast with contract fee; pause production |
| Script leak | Change campaign; rewrite affected scenes; accept awareness spike and risk |
| Test screening | Recut; reshoot; keep current cut |
| Breakout newcomer | Offer next-film option; wait; pass |
| Rival date change | Keep date; counterprogram; delay with cost |
| Facility failure | Repair; rent external capacity; pause |
| Awards buzz | Fund limited publicity; decline |

Full game: industry news feed, market shifts, labor disruptions, insurance claims, critical controversies handled without real-person references. Event effects are generated from data definitions and applied through validated commands. No real-world politics or celebrity news dependency.

## 17. Data and simulation architecture

### 17.1 Technical stack (proposed)
- React + TypeScript + Vite, static single-page application. Use React Router hash routing or a small typed hash router so refreshing a deep route on GitHub Pages works without a server rewrite.
- CSS variables and responsive CSS Grid/Flexbox; reusable component library for cards, tabs, dialogs, tables, sliders and progress. Charts using SVG or a lightweight chart library, with accessible fallback. No 3D engine.
- Pure TypeScript simulation package separated from UI and persistence; a reducer/command layer owns all state mutations. Use Zustand or React context with selectors; do not let UI mutate the simulation objects directly.
- IndexedDB for saves; browser localStorage only for preferences and active save ID. Use a small storage wrapper. Vitest for unit/integration tests; Playwright for browser flows. Pin dependency versions via lockfile; select compatible versions at project initialization, not in this document.
- A static asset manifest with relative/base-aware URLs; local fictional catalogs in JSON. No secret credentials, remote API dependencies, backend, authentication, or external services for initial release.

### 17.2 Repository layout
```text
maverick-movie-tycoon/
  .github/workflows/ci.yml
  .github/workflows/deploy.yml
  docs/GAME_DESIGN.md
  docs/mockups/
  public/assets/{posters,talent,facilities,brand}/
  src/
    app/{router,layout,store,commands}/
    ui/{components,theme,charts}/
    screens/{studio,projects,market,talent,facilities,awards,records,finance}/
    sim/{calendar,production,talent,market,release,finance,awards,events,progression}/
    data/{genres,talent,scripts,facilities,rivals,events,difficulty}/
    persistence/{indexedDb,validation,migrations,exportImport}/
    types/
    tests/{fixtures,unit,integration}/
  e2e/
  package.json
  package-lock.json
  vite.config.ts
  README.md
```

### 17.3 Domain data contracts
All IDs are unique, stable strings; all week fields integer absolute weeks; monetary values safe integer cents (reject out-of-range values); normalized scores finite 0–100. References validated on load. No Date.now or Math.random in simulation outcomes. UI timestamps for saved-at metadata may use wall clock; gameplay cannot.

| Entity | Essential fields |
|---|---|
| GameState | schemaVersion, gameVersion, campaignId, seed, weekIndex, difficulty, playerStudioId, entity maps, pendingDecisions, RNG version/counters, actionSequence, history, settings |
| Studio | id, name, cashCents, reputation, prestige, xp, dp, unlocks, facilityIds, debtIds, objectives |
| FilmProject | id, studioId, title, genreIds, audience, scope, rightsId, phase, phaseWork, scriptId, plannedBudget, incurredCost, contractIds, bookings, releasePlan, qualityComponents, forecasts |
| Script / IP | id, title, source, genre, quality, rights owner/terms/expiry, franchiseId |
| Talent | id, roles, attributes, genreFit, quote, bookings, careerHistory, relationships |
| Contract | id, talentId, projectId, role, start/end week, fee, installments, bonuses, participation, status |
| Facility | id, studioId, type, level, condition, capacity, bookings, costs, construction state |
| Booking | id, resourceId, projectId, startWeek, endWeekExclusive, capacityUnits, status |
| Market | weekIndex, regional baselines, genre indices, season, competing releases, current market snapshots |
| Release | id, projectId, territory plan, openingWeek, critic, audience, weekly ticket/gross/receipt rows, status |
| JournalEntry | id, sourceId, studioId, projectId?, earned/due/settled week, kind, amountCents, category, status |
| Award | id, season, organization, category, nominees, winner, resolvedWeek, campaignCosts |
| Decision / event | id, eventType, sourceId, issuedWeek, options, blocking, status, resolvedOption |
| Record | metric, scope, holderId, value, achievedWeek, provisional, campaignTag |

Journal entries use one unique source-event idempotency key per obligation or receipt; settlement updates status and cash once, not a second expense. Cash may be stored as a validated cache for performance; reconcile to opening funding plus settled journal flows. Store actual weekly receipts, awards and outcomes permanently; derived forecasts, dashboard aggregates and ranks may be recomputed. For large saves, archive resolved weekly event details to compact summaries while preserving film financial ledgers and annual records.

### 17.4 Commands and state transitions
```ts
type Command =
  | { type: 'CREATE_PROJECT'; input: NewProjectInput }
  | { type: 'GREENLIGHT'; projectId: string }
  | { type: 'SIGN_CONTRACT'; offerId: string }
  | { type: 'SET_BUDGET'; projectId: string; plan: BudgetPlan }
  | { type: 'BOOK_FACILITY'; booking: BookingInput }
  | { type: 'SET_CAMPAIGN'; projectId: string; plan: CampaignPlan }
  | { type: 'SCHEDULE_RELEASE'; projectId: string; week: number }
  | { type: 'RESOLVE_EVENT'; eventId: string; optionId: string }
  | { type: 'ADVANCE_WEEK' }
  | { type: 'START_CONSTRUCTION'; facilityType: string };
```
These are illustrative types; add commands for cancel, shelve/resume, loan draw/repay, research, awards campaign, upgrades and settings by release scope. `applyCommand(state, command)` returns either validated next state + domain events or an error + unchanged state. `advanceWeek(state)` uses the deterministic phase order in section 2. All command execution is synchronous or serialized; disable double-tap and reject duplicate action IDs. No hidden real-time ticks. Save after successful commands, not on every slider drag; preview edits before commit.

Randomness: implement a documented seeded 32-bit PRNG/hash with versioned test vectors. Independent stream key = `(campaignSeed, system, entityId, weekIndex, eventOrdinal)`; avoid sequence changes from rendering or filtering. Record resolved outcomes; migrations never rerun old weeks. Deterministic ordering and integer rounding for money. Test exact reproducibility across reloads and supported browsers.

### 17.5 Invariants
Cash, expense and receipts reconcile; one release per project/territory; one award winner per category/season; no negative tickets, durations, prices, capacity or completed work; no overlapping exclusive bookings; locked phases enforce gates; no release before production complete; no duplicated settlements, achievement rewards or event resolution. All derived values have finite fallback for zero denominators. Transactions fail atomically and a save never contains partially applied turns. Releasing and recording are separate from rendering; UI cannot trigger a payout by visiting a page.

## 18. GitHub Pages deployment and saves

### 18.1 Deployment target
GitHub hosts source code; **GitHub Pages hosts the playable website**. No repository has been created or deployed as part of this specification. Proposed repo name `maverick-movie-tycoon`; project URL pattern `https://<owner>.github.io/maverick-movie-tycoon/` (illustrative, not a live link). Public repo is simplest for initial Pages hosting; private repo eligibility depends on GitHub plan, and private source does not automatically mean the published website is private. GitHub Pages serves static files, so no server-side database or API can run there. Use client-side persistence.

### 18.2 Build and release process
1. Create repository and initialize Vite React/TypeScript; commit dependency lockfile and design docs.
2. Set Vite base to `/maverick-movie-tycoon/` for the project site (or derive from Pages configuration); all art and service-worker paths honor that base. Hash routes e.g. `#/projects/film-123` avoid deep-link 404s.
3. Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`; preview `dist` and verify assets under the repo base path.
4. In repository Settings → Pages → Build and deployment, select GitHub Actions. CI runs lint/typecheck/unit tests/build on PRs; deployment uses successful default-branch build, uploads `dist` as Pages artifact, and deploys with `pages: write` and `id-token: write`. Protect deployment to `main`; no publishing from untrusted PRs.
5. Verify actual Pages URL, load on iPad Safari, play tutorial and reload; tag releases V0.1.0, V0.2.0, etc. Document changes and migrations. Roll back by reverting or redeploying a known good compatible build; do not silently downgrade newer saves.

Workflow outline (illustrative; verify supported action releases and Node LTS at initialization):
```yaml
name: Deploy game
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: false
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - uses: actions/configure-pages@v5
      - run: npm ci
      - run: npm run typecheck
      - run: npm test -- --run
      - run: npm run build
      - uses: actions/upload-pages-artifact@v4
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```
The future project must create `.nvmrc` and the listed npm scripts. This is not an executed workflow. For a public repository, confirm assets and catalogs contain no private information or secret keys. GitHub Pages published code and save format are inspectable; client-side saves cannot be cheat-proof. No competitive leaderboard security is claimed.

### 18.3 Save design and iPad operation
Three named career slots in MVP plus autosave for the active slot; Full game unlimited within storage budget. Save metadata: campaign name, schema version, game version, week, cash, last saved timestamp, difficulty. Store full state in IndexedDB, atomic transaction for state + metadata, with previous-good snapshot retained until next successful write. Autosave on successful commands/week advance, manual Save Now, export JSON and import from Files; no dependence on unload handlers. Show last saved status and handle quota/security errors without claiming a successful save. If save fails, offer immediate JSON export and keep in-memory state accessible.

Import: validate JSON size (starter cap 25 MB), schema version, required fields, bounds, cross-entity references and financial invariants; reject unsupported future schemas, migrate older versions stepwise with backups, preview campaign/date before import, default to new slot. Never execute embedded code or HTML from saves. Multiple tabs: use a per-save lock or revision compare-and-swap; if stale, require reload/export instead of overwriting newer state.

GitHub Pages does not provide cross-device save sync. Safari browser data may be cleared or evicted; exported JSON backup is essential. Use Safari Add to Home Screen for app-like launch; a web app manifest and offline service worker are V0.5 features. Offline cache must use versioned assets, no stale incompatible shell; prompt to save/reload before applying update. Test actual Safari on iPad, including portrait, landscape, background/foreground, home screen launch and import/export. Do not claim PWA/offline support until implemented and verified.

References for deployment (official GitHub documentation):
- [Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Using custom workflows with GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Creating a GitHub Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## 19. Development roadmap and backlog

Each phase ends with a playable, versioned build and regression checks. Do not build all screens before the simulation loop works. No calendar delivery dates assumed; the milestones are scope gates. Existing visual mockups are design references, not completed code.

| Version | Primary scope | Exit criteria |
|---|---|---|
| V0.1 — Vertical slice | Shell, new game, seeded time, one original film, cast, basic budget, production, release, ledger, browser save, Pages CI | Player completes one film and reloads without losing state; actual published game works on iPad |
| V0.2 — Studio operations | Multi-project slate, talent directory and contracts, bookings, facilities/rentals, finance, loans, event decisions | Two overlapping projects respect bookings and cash; stage upgrades affect throughput |
| V0.3 — Living market | All seven screens, market trends, three rivals, release calendar, marketing, competition, awards ceremony, records | Rival releases affect player; awards and records are persistent and reproducible |
| V0.4 — Industry depth | IP and sequels, talent career growth, full rivals, regional distribution, expanded awards, development points | Franchise rights enforce expiry; contracts and receipts reconcile across regions |
| V0.5 — Polish & resilience | Responsive refinements, tutorial, richer asset catalog, home screen/offline, accessibility, migration and balancing | iPad flow, save recovery, long campaign and accessibility targets pass |
| V0.9 — Beta | Remaining V1 scope, tuning, exploit fixes, stress testing, documentation | No critical bugs, reproducible simulation, balanced scenario suite |
| V1.0 — Full game | Stable complete core campaign | All mandatory acceptance criteria pass; published release tagged |

### 19.1 Implementation backlog (issue-ready)
| ID | Priority | Work item | Dependency / acceptance |
|---|---|---|---|
| CORE-01 | P0 | Initialize repo, build, deploy workflow | Vite project base; CI passes; Pages smoke test |
| CORE-02 | P0 | State types, seeded PRNG, turn reducer | Same seed/action sequence produces same state |
| CORE-03 | P0 | Journal and commitments | Ledger exact to cent; invalid command atomic |
| SAVE-01 | P0 | IndexedDB, save slots, import/export | Reload and corrupt-file recovery tested |
| UI-01 | P0 | Theme, shell, tabs, responsive cards | All primary routes navigate; no body overflow |
| UI-02 | P0 | New game, dashboard, calendar/advance | New save and 4 weekly turns persist |
| FILM-01 | P0 | Project wizard and script generation | Scope/budget validated; project appears in slate |
| TAL-01 | P0 | Talent selection and simple contract | Fees reserved, availability enforced |
| FILM-02 | P0 | Stage state machine and capacity | All gate failures explain blocker |
| MKT-01 | P0 | Basic campaign, release plan and forecast | Campaign cost and date reflected in UI |
| REL-01 | P0 | Quality, tickets, theatrical ledger | Opening subset; receipts settle once |
| FIN-01 | P0 | Project report and basic cash-flow view | Worked example exact; source drilldown |
| UI-03 | P1 | Full Project tabs and slate filters | Two simultaneous films, separate state |
| TAL-02 | P1 | Contracts, negotiation, availability calendar | Overlapping hire rejected; termination preview |
| FAC-01 | P1 | Facilities and construction | Capacity begins only on completion |
| FIN-02 | P1 | Debt and distress handling | Unpaid obligation blocks discretionary spend |
| EVT-01 | P1 | Events/inbox and decision commands | Blocking decisions stop batch advance |
| MKT-02 | P1 | Demand, rival schedules and competition | Player can compare alternative release dates |
| AWD-01 | P1 | Annual nominations and awards | Only eligible released films; no duplicates |
| REC-01 | P1 | Records and history | Stable rankings, metric definitions, filters |
| IP-01 | P2 | Script options, IP and franchise rights | Expired rights block greenlight/release |
| REL-02 | P2 | International and secondary windows | No overlapping rights or duplicate revenue |
| PROG-01 | P2 | XP/DP and research | One reward per qualifying event |
| POL-01 | P2 | PWA, art, accessibility, performance | Actual iPad QA; offline update safe |
| QA-01 | P0 ongoing | Regression fixtures and scenario simulations | All P0 failures block merges |

P0 = first playable critical path; P1 = V0.2–0.3 core breadth; P2 = V0.4–1.0 expansion. Implement issue-by-issue in small PRs. Each issue specifies affected commands, UI, data changes, acceptance tests and save migration impact. Suggested workflow: branch `feature/<issue-id>-<slug>`, open PR, run CI, review, merge, automatic Pages deploy. Do not make a major schema change without migration fixture.

## 20. Testing and balancing

### 20.1 Test matrix
| Test | Expected result |
|---|---|
| New game → release → reload | Same week, phase, cash, awards/records and next seeded outcome |
| Identical seed + commands | Canonical state equality ignoring real-time save metadata |
| Signed actor overlap | New contract rejected; no fee debited |
| Underfunded greenlight | Command rejected with exact funding gap |
| Production cost overrun | Confirm plan adjustment or pause; no double charge |
| Facility construction | No capacity before completion; maintenance closure respected |
| Release date before ready | Rejected or flagged as blocked; cannot generate ticket sales |
| Two releases over regional cap | Total admissions never exceed pool after allocation |
| Theatrical $70M example | Studio receipts $27.9M, net project contribution $6.9M with stated assumptions |
| Advance after release | One earned row per territory/week, one settlement per obligation |
| Debt draw/payment | Cash and liabilities change; principal not operating revenue/expense |
| Annual awards | Eligibility window correct; one winner/category; no duplicate reward |
| Import malformed/future save | Rejected safely, existing save unchanged |
| Interrupted save / two tabs | Previous snapshot or conflict message; no silent overwrite |
| 50-year simulated career | No overflow, invalid references, unbounded per-turn work or impossible bookings |
| iPad 1024×768 / portrait | Tap targets, readable cards, no horizontal body scroll or clipped dialogs |
| Reduced motion / keyboard | Focus order, named controls and nonanimated alternatives work |
| GitHub Pages deep link | Hash navigation and images work when refreshed under project base |

### 20.2 Balance suite
Run automated headless simulations using a policy bot (not player AI) across at least 100 seeded campaigns per difficulty for 10 years; policies: cautious indie, mid-budget slate, tentpole-heavy, prestige-focused, trend-chasing, random legal. Compare survival, gross distributions, median project ROI, cash trough, market share, awards distribution, facility utilization, release cadence and turn latency. Target hypotheses, not validated results: a cautious standard player should have a viable survival path in most seeds; profitable films should be meaningfully common but not guaranteed; overspending and crowded releases should reduce profitability; no strategy should dominate across every seed; quality-oriented low-budget films should sometimes outperform expensive films on ROI. Adjust catalog and config constants, not hard-code guaranteed wins. Add fixed-seed regressions for discovered exploits. Never silently rebalance already released films.

### 20.3 Performance and accessibility targets
At launch: initial app shell under 2 MB compressed excluding lazy-loaded art; optimized WebP/JPEG assets, no video autoplay, reserve thumbnail dimensions. Aim for UI response under 100 ms for common actions, weekly simulation under 250 ms in ordinary 10-year campaign, batch operations chunked to preserve responsive progress. Stress test 50 years, 8 rivals, 2,000+ released films; record measured performance on real iPad hardware before declaring targets met. Use memoized selectors, pagination/virtualization for catalogs and records, and bounded event logs. WCAG 2.2 AA is a target; test contrast, labels, zoom, keyboard navigation and VoiceOver. No claim of conformance until audited.

## 21. First playable scenario and decisions

### 21.1 Suggested V0.1 experience
Start January 2025, $25M cash, no debt, leased office, 20 reputation. Three scripts offered: **Harbor Point** (mystery thriller, $5M suggested budget), **Second Chances** (drama, $3M), **Black Ridge** (action thriller, $9M). These are fictional starter concepts; the mockup late-game Horizon Dawn is not preloaded into a new career. A small fictional talent catalog of 20 actors, 8 directors and 8 writers with varied fee/craft/availability supports early tradeoffs. Three rival studios have staggered release dates; initial market data is seeded. In V0.1 rival releases may be scripted to demonstrate basic congestion, then become dynamic in V0.3.

Tutorial (skippable, no forced spending): select a script, assign a writer/director/lead, approve an affordable plan, advance development/pre-production/filming/post, reserve a rental stage, fund a modest campaign, pick a release week, watch receipts and compare gross to actual profit. On theatrical close, view record and start a second title. Tutorial hints explain commitments and remaining cash. A first-film failure is possible; recovery options are available. Demo fixtures for all later screens may be supplied as a separate tagged sample save, never confused with career history.

### 21.2 Definition of done for first playable
- The URL is actually deployed and accessible on iPad Safari, not just a repository of code.
- A player can start a new career, create a film, cast it, complete production, market, schedule and release it, then receive studio income and see results.
- Money, progress, market indicators and records come from working state, not static mockup labels.
- Reload restores the same save; export/import works; no mandatory external services.
- Errors and blocked actions are understandable, all primary controls work or are explicitly labeled locked, and visual style matches the selected reference.
- Tests cover cash, release, availability, deterministic time and save persistence. No known critical issue, no exposed credentials, and deployment instructions are in README.

### 21.3 Design decisions pending user approval
| Decision | Proposed default / consequence |
|---|---|
| Starting era | 2025 modern campaign; historical decades deferred |
| Fictional vs real catalogs | Fictional talent, studios and awards; generated/cleared art |
| Difficulty and start funds | Standard $25M, weekly turns, no real-time wait |
| Theme | Navy/purple everywhere; gold award imagery; reject sports mockup |
| Revenue | Gross separate from studio receipts, transparent management accounting |
| Save location | Local iPad/browser IndexedDB plus manual export, no sync initially |
| Deployment | Static GitHub Pages; no repository or game deployment in this design deliverable |
| Advanced scope | Streaming ownership, TV, acquisitions and multiplayer after core V1.0 |

These defaults are chosen to make the design implementable without blocking on preliminary questions. They are not yet playtested and may be revised before coding. All formulas, content values and UI assets are prototypes. Maintain this document in GitHub as the source of truth; amend it when a mechanic, feature boundary or data contract changes.

**End of specification — next development gate: V0.1 vertical slice.**
