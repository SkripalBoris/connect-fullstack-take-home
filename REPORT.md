# Phase 4 — UX & Accessibility Audit Report

Scope: frontend (`frontend/`). No backend code changed in this phase.

## Findings and fixes

### Keyboard access & native controls
- Replaced clickable `div`/`span` elements with native `<button>` elements:
  - filter tabs (`FilterTabs`),
  - transaction cards (`TransactionCard`),
  - the details-dialog close control (`TransactionDetails`).
- Added visible `:focus-visible` outlines to tabs, cards, close button, retry buttons and the results region.
- Increased hit targets: tabs `min-height: 36px`, transaction cards `min-height: 48px`, dialog close button `32×32px`.
- Decorative emoji icons are now `aria-hidden="true"`.

### Details dialog
- Added `role="dialog"`, `aria-modal="true"` and `aria-labelledby` pointing at a real `h2` title (`useId`).
- Focus moves into the dialog (close button) on open, is trapped with Tab/Shift+Tab, and is restored to the invoking element on close.
- Escape-to-close is preserved; the page behind the dialog is made `inert` while it is open (removed on close).

### Async and error states
- Results are wrapped in a labelled region (`role="region" aria-label="Transaction results"`) with `aria-busy` tied to `isFetching`.
- The polite live region now announces distinct states: loading, updating, error, empty, and page summaries with correct from/to counts.
- Missing data is no longer coerced to an empty list (`data?.transactions`, not `?? []`): "no data yet" no longer renders the empty state.
- Error state shows a Retry button wired to `refetch`; an `ErrorBoundary` catches render failures and offers "Try again".

### Structure & semantics
- `App` renders `<main>`; page title is `h1`; date-group labels are `h2`.
- Transaction date groups are `<ul>`/`<li>` lists containing real buttons; separators moved to the `li` so the last card renders correctly.
- Dates use `<time datetime="…">` in both the list and the details dialog; the "Unknown date" bucket renders plain text (no invalid datetime) and is always ordered last.
- Long transaction detail text is truncatable but keeps the full value in `title`.

### Tabs & pagination
- Filter tabs are a labelled `role="group"` of buttons with `aria-pressed`; the active tab now has a real visual `.active` style.
- Current page uses `aria-current="page"` plus `aria-disabled="true"` (instead of `disabled`) so focus is not dropped; the active-page style targets `[aria-disabled='true']`.
- After paging, focus moves to the results region (which has an accessible name), and the pagination wraps on narrow screens.

### Color, contrast & preferences
- Darkened low-contrast tokens (muted text, borders, accent, cancelled badge text) to improve text contrast; accent used for focus rings.
- Added `color-scheme: light dark`, dark-mode token overrides via `prefers-color-scheme`, `forced-colors` token mapping, and a `prefers-reduced-motion` reset.
- Added `<noscript>` fallback and responsive page padding at `max-width: 420px`.

## Tests added/updated
- `FilterTabs`: `aria-pressed`, keyboard activation.
- `TransactionCard`: keyboard activation, decorative icon hidden.
- `TransactionDetails`: dialog semantics/labelling, focus move + trap + restore, close button.
- `TransactionsList`: empty state, Unknown-date ordering, `<time>` semantics, `ul`/`li` structure.
- `BalanceOverview`: `aria-current`/`aria-disabled`, inert background while dialog open, `aria-busy`, no premature empty state, error + retry, focus after paging.
- New `ErrorBoundary` tests: fallback alert, retry recovery.

## Verification
- `./mvnw test` (Maven is not installed on PATH; the wrapper runs the same Maven build): **31 tests, 0 failures** (controller 9, repository 10, service 12).
- `npm test` (frontend): **10 files passed, 80 tests passed, 2 todo**.
- `npm run build`: `tsc` type-check and Vite production build succeeded.

## Risks / open questions
- Contrast was improved by adjusting tokens, but no automated axe/contrast measurement was run in this change; a manual spot check with browser tooling is recommended.
- The focus trap covers Tab cycling among focusable elements; it does not add scroll locking or handle focusable elements added dynamically outside the dialog.
- Dark/forced-colors support is token-based; it has not been visually verified on real devices or with actual screen readers.
