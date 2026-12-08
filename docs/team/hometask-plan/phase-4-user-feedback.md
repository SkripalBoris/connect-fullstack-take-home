# Phase-4 user feedback — plan updates (not implemented)

Branch `4-fix-ui-ux-a11y`. **Plan-only revision.** No app-code changes; no push; no test weakening. Incorporate into next `4-followup` branch off `4-fix-ui-ux-a11y` (or `main` once `4` merges), separate reviewable branch, per-phase QA + reviewer + `team-ux` + `team-critic-last`. 

## User comments (must / should; provisional)

### F-UX-1 Theme toggle (top right)
- **Ask:** add a **theme toggle** in the **top right corner** to switch **light / dark**. 
- **Current state:** `prefers-color-scheme`, `color-scheme`, `@media (prefers-color-scheme: dark)`, `forced-colors`, `color-scheme` meta + `noscript`; **no explicit user toggle**. 
- **Design:** place in `BalanceOverview` header / `App` top-right; **native `<button>`**, `aria-label`, **`aria-pressed`** or `role="switch"` + `aria-checked`, keyboard; icon + **text/`title`**, not color-only; **Sun/Moon or "Light/Dark"** label; no purple. 
- **State:** `theme: 'light'|'dark'|'system'`; toggle switches `light`↔`dark`; **persist `localStorage`**; **default `system`** follows `prefers-color-scheme`. **Respect `forced-colors`.** 
- **Implementation:** `data-theme="dark|light"` on `<html>`; token switches scoped `[data-theme="dark"]`, retaining `@media (prefers-color-scheme: dark)` only for `system`. **No flash on reload** (inline pre-paint script or server attr); `color-scheme`. 
- **A11y tests:** keyboard, SR name + pressed + checked + state announcement, contrast **both modes**, persistence + restore, `forced-colors`, reduced-motion. 
- **No invented contrast;** re-measure after re-palette. 

### F-UX-2 Pin pagination to bottom + stop jumping when content height changes
- **Ask:** **pin pagination to bottom**; currently it **moves/jumps** when content height differs. 
- **Current state:** `.pagination` after list, `flex-wrap`, page reset, `placeholderData: keepPreviousData`, page `aria-live`, focus-to-results; **page height varies** (32 vs 10 vs `Unknown`, empty/loading/error + filters/page), pagination Y-position shifts; stale-page handling partial. 
- **Plan:** `.results` (or `.app`) `min-height`; **content region `flex:1`, pagination `margin-top`, reserve space**; **`position: sticky; bottom: 0`** (not `fixed` unless product wants persistent bottom bar); `background`, `z-index`, `padding`, `border-top`, `box-shadow`, safe-area; `flex-shrink:0`. 
- **Layout:** `body`/`.app` `min-height: 100dvh`; `main` `display:flex; flex-direction:column`. If sticky-inside-scroller, ensure scrollport + `scroll-padding`. 
- **Stability:** **no silent height changes**; keep `.results` `min-height` for last/full/empty/loading + `placeholderData`, `aria-busy`, `skeleton`, avoid `??[]`; **clamp `page`** to `totalPages`; correct **stale-page** rendering; **keep `page` reset**; `aria-live` only announce correct rendered `data.page`. **Do not** make pagination `fixed` overlay content; `inert` only applies when dialog open. 
- **Tests:** last page with 2 vs full 10; `Unknown`, empty, error, loading, filters reset; screenshot/geometry check pagination Y stable; keyboard + screen-reader; 320px + reflow + 200% zoom; no push. 

### F-UX-3 Add margins to main content
- **Ask:** add margins to **main content**. 
- **Current:** `.app` max-width + padding horizontal + `<main>` + header spacing; inner margins partly reset; responsive `@media` horizontal padding. 
- **Plan:** `main.app`/`.app` `margin-inline:auto`, `padding-block`, `padding-inline`, `max-width`, `margin-block`, safe-area; inner section spacing `gap`, `margin-block`; keep responsive `320px` + reflow + zoom; don't break `min-height`/pagination. 
- **Tests:** visual + responsive 320 / 768 / wide; h1/content/spacing; no double scrollbar. 

### F-UX-4 Side panel margins + style
- **Ask:** **side panel almost no margins; fix its style.** 
- **Current:** `TransactionDetails` `.overlay`,`.panel`,`.closeBtn`,`.title`,`.content`,`.hero`,`.row`,`.section`. 
- **Plan:** outer `.overlay` `padding`, `safe-area`; inner `.panel` `margin`, `padding`, `gap`, `max-height:100dvh`, `overflow-y:auto`, `overscroll-behavior`, `max-width`, `border`, `border-radius`, shadow; **not `margin:0/padding:0`.** `.closeBtn` spacing; title/section spacing; rows `margin/padding`; `.hero` `margin`. 
- **Responsive:** full-screen/sheet on narrow screens with **safe margins**; `@media (max-width...)`; `max-height` + internal scroll; **restore-focus, `inert`, Escape, `aria-modal`, labelledby** preserved; no overlay click required. 
- **Tests:** screenshots; keyboard/SR; `Unknown`; long title/reference; mobile + zoom; contrast in light/dark + forced-colors. 

### F-UX-5 No purple; less AI-looked
- **Ask:** **"I don't like purple color, could you make it less AI-looked."** 
- **Current purple source:** dark-mode accent tokens `#bb86fc`, accent-hover, accent-light; meta `color-scheme` not itself purple; `noscript` colors; badge pastels. Light accent `#2f6fb0`. 
- **Replace purple** with restrained **non-purple** palette. **Candidates** (provisional; **must re-measure WCAG**): 
  - light accent **muted petrol/teal / slate blue / deep olive / brass-neutral**; 
  - dark accent **soft teal or warm amber**, no `#bb86fc`. 
  - **Recommendation:** a calm "salon" palette: **warm neutral + petrol** rather than purple; **no purple, no AI gradient**. 
- **Less AI-looked hygiene:** **keep original per-type icons** (user correction); `aria-hidden` decorative; **no SVG replacement**; no bubbly purple shadows; no glassy gradients; flat hairline borders; restrained radii; sentence-case; real data; `formatCurrency` `EUR` honesty + **currency from data** follow-up (F9); no invented contrast. 
  - **Correction honesty:** earlier phase-4 note suggesting emoji→SVG/none conflicts; **user says keep original per-type icons**; actual restored `transactionCardUtils` **original emoji + `aria-hidden`**. **No purple still holds.** 
- **Keep F1-F14, contrast, `forced-colors`, dark + light;** re-measure accent + hover + focus + badge + border **both modes + forced-colors + print**. 

### F-UX-6 Explain `it.todo` tests — why do we have them?
- **What `it.todo(...)` means (Vitest):** a **registered placeholder test**; it is **not run**; it shows **known unimplemented/uncertain coverage**; reported as **"todo"**, not **passed**; output like `X passed + 2 todo`, **not** all-pass. It is **honest** that behaviour is **not verified**, rather than testing wrong current behaviour or pretending coverage. But it is **not proof of correctness**, and counts are **not** full coverage. 
- **Hard no-test-weakening rule:** `it.todo`s are added only to **not lock in known-buggy current behavior**; convert to real assertions when contract/fix lands; **don't** silently remove; **don't** mark green if can't verify. 
- **Currently in repo (only 2):** 
  1. `balanceUtils.test.ts:101` `it.todo('treats a paid invoice as negative balance impact (known-buggy; fix pending)')` (**actual currently-named `it.todo` title**; my phase-1 shorthand, **not** a project requirement or proven bug) — `balanceImpact` currently returns `-tx.netAmount` for PAYIN + PAYOUT and `+tx.netAmount` for ORDER; FAILED payout→0 (`balanceUtils.ts:42-48`). Comment says PAYIN/PAYOUT reduce balance; `PAYIN` name and absent project semantic conflict; **not asserted as bug; domain must confirm `netAmount` sign + PAYIN direction + rendered `.negative` + balance-side**. 
  2. `balanceUtils.test.ts:123` `it.todo('computeClosingBalances page-local behaviour (known issue; phase 3 sets intended contract)')` (**actual currently-named `it.todo`**) — **original T1 scout finding applied to pagination**; legacy `computeClosingBalances(running=0)` is response-scoped; app uses server `closingBalance` + `getClosingBalancesByDate`. Convert when per-day + `Unknown` + `toDate` + filtered + full-account vs period contract frozen; **or delete legacy `computeClosingBalances`.** **Remaining verified follow-up is `getClosingBalancesByDate`, esp. day-split across pages + `group[0]`.** 
- Phase-3 `getClosingBalancesByDate` known follow-ups (not `it.todo` currently): **day-split across page boundary**; **`group[0]` per-page**; **`Unknown` ordering**; stale-page; per-day vs period totals. 
- Earlier `it.todo`s (e.g. `Unknown` invalid date, `PAYIN`, page-local) were **converted to real tests or replaced** in phase 3/4 where contracts landed; don't recreate stale list. 

## Next step
Pick `4-followup`. Reconcile **PAYIN semantic** + **PAYIN/PAYOUT/PAYIN sign** + PAYIN title + comment; verify actual domain `netAmount` sign. Finalize **pagination-bottom strategy (`sticky` vs `fixed` + `min-height`)**; **main + side-panel spacing**; **palette replacement + contrast re-measure**; **theme persistence + no-flash**; remove or convert `it.todo`s; **axe + keyboard + SR + light + dark + forced-colors + 320px + 200% zoom + reduced-motion**; QA + reviewer + `team-ux` + `team-critic-last`; **commit `4` follow-up; no push.**
