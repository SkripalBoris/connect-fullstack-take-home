# Phase 7 — component refactoring + CSS tokens

**Plan only. No app-code edits.** Baseline `6-result-count-selector`, committed `5837d42`.
**Branch:** `refactor/frontend-structure-css`.
**Order:** Phase 7 first; Phase 8 `feature/date-range-picker` branches after refactoring.
**Constraints:** no push; no test weakening; no unrelated redesign; no `.gitignore`, `.env*`, `opencode.json*`, `.opencode/**`, policy, or schema changes. Tests move/split only while preserving every assertion; no test removal except proven duplicates with equal or stronger coverage.

## Current verified inventory

**Components** (`frontend/src/components`): `BalanceOverview` + `ErrorBoundary`, `FilterTabs`, `TransactionCard` + `TransactionCardSkeleton`, `TransactionDetails` + `DetailRow`, `TransactionsList`, `ThemeToggle`.
**BalanceOverview tests:** `BalanceOverview.test.tsx`, `pagination.test.ts`; `frontend/src/hooks/useTransactions.test.tsx`.
**TransactionDetails tests:** `TransactionDetails.test.tsx`, `DetailRow.test.tsx`, `utils/formatPaymentMethod.test.ts`, `utils/formatCommissionPercent.test.ts`.
**TransactionCardSkeleton tests:** `TransactionCardSkeleton.test.tsx`.
**Convention:** tests currently co-located, not `tests/`. No `frontend/src/utils`. `TransactionDetails/utils` exists; `BalanceOverview` pure pagination exists. Shared `frontend/src/hooks`, `BalanceOverview/balanceUtils`, `TransactionCard/transactionCardUtils`.
**Rendering pieces:** `TransactionsList`, `TransactionCard`, `FilterTabs`, `ThemeToggle`, `TransactionDetails`, `ErrorBoundary`, `TransactionCardSkeleton`, `DetailRow`; `TransactionDetails` has only `TransactionDetails`.
**TransactionCardSkeleton** currently lives in `frontend/src/components/TransactionCard/`, not standalone folder.

## 1. CSS variables: font size + gap + margin

Add semantic tokens in `frontend/src/App.css`; retain existing `--spacing-xs/sm/md/lg/xl`. Do not invent replacements or rename shared tokens without checking. No raw numeric `gap` found; currently `gap` uses `var(--spacing-*)`. Don’t create unused `--gap-*`; optionally alias `--gap-xs/sm/md` to existing spacing only if renaming. Tokenize raw margins + numeric font sizes. Not padding in this phase.

### Font-size inventory

Actual hardcoded `font-size` candidates:
- **BalanceOverview:** 24, 12, 13, 14×5, 20; `.heading`, result-count, state/retry/pagination.
- **FilterTabs:** 14.
- **TransactionsList:** 14, 13, 13, 11.
- **TransactionDetails:** 18, 24, 18, 16, 12, `clamp(24px, 6vw, 32px)`, 13, 13.
- **TransactionCard:** `inherit`, 18, 14, 13, 14, 11.
- **ThemeToggle:** 13.

Suggested preserve-values token scale, subject to visual check:

```css
--font-size-2xs: 11px;
--font-size-xs: 12px;
--font-size-sm: 13px;
--font-size-base: 14px;
--font-size-md: 16px;
--font-size-lg: 18px;
--font-size-xl: 20px;
--font-size-2xl: 24px;
```

`clamp(24px,6vw,32px)` may reuse `--font-size-2xl`, `--font-size-amount-max:32px`, or stay explicit if only used once; no token just for convenience. Replace `inherit` only when appropriate.

### Margin inventory

Reuse `--spacing-*`. Replace raw `margin`, `margin-*`, `scroll-margin-block` where practical. Actual raw values include `margin:0`, `margin-bottom:0`, `margin-left`, `margin-right`, `margin-top`, `margin-inline`, `margin-left:auto`, `margin-top:auto`, `margin:-1px`, `margin-inline:auto`.
Only define `--margin-none`, `--margin-negative-xs`, `--margin-auto`, `--margin-inline-auto`, `--margin-block-auto` if required. Layout keywords are not automatically variables. Existing spacing references stay `var(--spacing-*)`. Screen-reader `margin:-1px`, `srOnly`, can remain technical if tokenizing harms clarity; say explicitly in review. **Requirement target is no raw margin value, but preserve semantics.**

## 2. `BalanceOverview.tsx` decomposition

### Current functions + derived state

**Local callbacks:** `handleFilterChange`, `handleResultCountChange`, `goToPage`, `goToPreviousPage`, `goToNextPage`, `handleTransactionClick`, `handleCloseDetails`, `handleRetry`.
**State:** `filter`, `page`, `resultCount`, `selectedTransactionId`, `showSlowFetching`, `resultsRef`, `pendingFocusRef`.
**Setters:** `setFilter`, `setPage`, `setResultCount`, `setSelectedTransactionId`, `setShowSlowFetching`; `refetch`.
**Effects:** `pendingFocus` + `resultsRef.focus`, stale-page clamp, skeleton timer.
**Memos:** `selectedTransaction`, `paginationWindow`; `getPaginationWindow`.
**Derived:** `transactions`, `isBusy`, `isFetchingUncached`, `showSkeleton`, `totalPages`, `totalElements`, `pageSize`, `currentPage`, `visibleCount`, `isPrevDisabled`, `isNextDisabled`, `liveMessage`, `type`.
**Existing pure external logic:** `getPaginationWindow`, `MAX_VISIBLE_PAGES`, `getBalanceFilterItems`, `formatCurrency`, `formatDate`, `getClosingBalancesByDate`, `groupTransactionsByDate`, `UNKNOWN_DATE_KEY`, `getTransactionDisplay`, `getStatusLabel`, `getStatusClass`.
**Constants:** `SKELETON_DELAY_MS=500`, `SKELETON_COUNT=3`, `MAX_VISIBLE_PAGES=5`.

### Required standalone components

#### `ResultCount`
- `value: TransactionResultCount`, `onChange(value)`, rendered `Number of results`, `id`, `className`, options `10`, `20`, `all`.
- pure `getNextResultCount(rawValue:string): TransactionResultCount`.
- **State location:** keep `resultCount` in `BalanceOverview`; component only calls `onChange`.
- Parent `handleResultCountChange` `setPage(0)`, `setResultCount`, preserve filter + date range; query `size`.
- Move `.resultCount*` CSS + tests; test value/change/keyboard/focus + alignment.

#### `Pagination`
- props `page`, `totalPages`, `onPageChange`, `onPrevious`, `onNext`, `isPrevDisabled`, `isNextDisabled`.
- Render `nav aria-label="Transaction pages"`, prev/next, `getPaginationWindow(page,totalPages,5)`, first + last + `'ellipsis'`; max-5 + first + last; `aria-hidden` ellipses; `aria-label`, `aria-current`, `aria-disabled`, `aria-label="Go to page N"`; current page not disabled-interaction replacement; render only `totalPages >1`.
- `goToPage`, `goToPrevious`, `goToNext`, `isPreviousDisabled`, `isNextDisabled`, `isCurrentPage`, `clampPage`, `getPaginationState`, `getPageButtonLabel`, `makeEllipsisKey`, `render...` only if tested + readable.
- Keep `.pagination`, `.pageButton`, `.activePage`, `.paginationEllipsis`; `.pagination` `sticky bottom`, `margin-top:auto`, `padding`, `gap`; CSS vars.
- component + pure tests incl. keyboard, `aria-current`, first/last, ellipses, disabled, `onPageChange`, max5.

#### `TransactionCardSkeleton`
Move `TransactionCardSkeleton.tsx`, `.module.css`, test to `frontend/src/components/TransactionCardSkeleton/`.
Keep `count=3`, `aria-hidden`, card shape, icon/content/amount/badge placeholders, `@keyframes pulse`, `prefers-reduced-motion`, responsive, no `role="status"`, no skeleton announcement. Update `BalanceOverview` import.

#### `DetailRow`
Move `DetailRow.tsx`, test to `frontend/src/components/DetailRow/`.
Keep `label`, `value`, `dateTime`, `title`, conditional `<time dateTime>`, truncation, `.row`, `.rowLabel`, `.rowValue`.
**CSS ownership:** copy/migrate classes into `DetailRow.module.css` or shared `DetailRow.module.css`; do not break `TransactionDetails` selectors. Update import.

#### `useLiveMessage`
- `useLiveMessage(input): string`; pure `getLiveMessage(...): string` in `utils/getLiveMessage.ts`.
- Input `isLoading`, `isError`, `hasData`, `isFetching`, `totalElements`, `totalPages`, `page`, `pageSize`, `currentPage`, `visibleCount`, etc.
- Existing messages `Loading transactions.`, `Failed to load transactions.`, `Updating transactions.`, `No transactions found.`, `Page X of Y. Showing A to B of T transactions.`.
- test initial/loading/error/empty/updating/full/partial + Unknown unaffected; hook memoization test.

### Custom hooks to consider

Only extract when they reduce real complexity; don’t wrap trivial assignments.

- **`useBalanceOverview(supplierId,filter,page,resultCount)`** for `useTransactions`, totals, derived + callbacks; rendering-only `BalanceOverview`. Preserve `staleTime`, `gcTime`, query keys, `keepPreviousData`, `isPlaceholderData`, `removeQueries`, `setQueryData`, `hashKey`, `transactions-total`, `closingBalance`, inclusive filters, `page=0` reset, `filter`, `resultCount`, `dateRange` in Phase 8.
- **`usePagination(totalPages,maxVisiblePages=5)`** + **`usePaginationFocus(resultsRef,isFetching,page)`**; preserve `page`, `goTo*`, `resetPage`, `paginationWindow`, `is*Disabled`, `currentPage`, `totalPages`, `pendingFocusRef`, `resultsRef`, `aria-busy`, `scroll-margin-block`, `resultsRef.focus`; page clamp + reset + focus tests. Don’t duplicate `Pagination` logic.
- **`useSkeletonVisibility(isFetchingUncached,isLoading,delay=500)`**; `setTimeout`, cleanup, cached bypass, reset, error. Fake-timer tests slow/fast/cached/unmount + 499/500.
- **`useClampedPage(page,totalPages,setPage)` / `useStalePageClamp`.**
- **`useSelectedTransaction(transactions,selectedTransactionId)`**; `handleTransactionClick`, `handleCloseDetails`, `selectedTransaction`, id-selection, stale id, page/filter changes; id not object identity. Side panel `aria-modal=false`, `aria-labelledby`, focus move + restore + Escape; no `inert`, no modal, no full Tab trap.
- **`useFiltersAndResultCount()`**; `handleFilterChange`, `handleResultCountChange`, `resetPage`, query key; `filter` `page` `resultCount`; persist Phase-8 `dateRange`.
- `useRetry(refetch)` only if expanding error UX.

### Other existing components to analyze, not blanket rewrite

- **TransactionDetails:** `useFocusReturn`, `useEscapeKey`, `useDialogFocus`, `useId`, `titleId`, `closeButtonRef`, `display`, `statusClass`, `formatPaymentMethod`, `formatCommissionPercent`, `formatCurrency`, `DetailRow`. Conditional `reference`, `paymentMethod`, `feeAmount`, `newCustomer`, commission, date, description, net amount, status, hero. Possible `TransactionDetailsHeader`, `TransactionDetailsBody`, `TransactionDetailsRows`, `TransactionHero`, `TransactionAmount`, `TransactionStatus`, `TransactionCommission`, `PaymentMethod`, `NewCustomer`, `TransactionDate`, `TransactionReference`, `TransactionDescription`, `TransactionNetAmount`, `TransactionPaymentMethod`. Only split when it removes duplication or improves tested readability. `formatPaymentMethod`, `formatCommissionPercent` already in `TransactionDetails/utils`. No test loss.
- **TransactionsList:** `grouped`, `orderedGroups`, `closingBalances`, `UNKNOWN_DATE_KEY`, `formatDate`, `formatCurrency`, `getClosingBalancesByDate`, `groupTransactionsByDate`, Unknown last. `useGroupedTransactions`, `useOrderedGroups`, `useClosingBalances`, `getOrderedGroups`, `getClosingBalances`, `DateGroup`, `DateHeader`, `DateTotal`, `TransactionCardList`, `TransactionGroup`, `UnknownDate`, `EmptyState`. Keep server-authoritative full filtered `closingBalance`, `getClosingBalancesByDate`, not `computeClosingBalances`, not page-local.
- **TransactionCard:** `display`, `statusClass`, `isNegative`, `detailText`, `onClick`, `getTransactionDisplay`, `getStatusLabel`, `getStatusClass`, `formatCurrency`. `useTransactionCardDisplay`, `getTransactionDetailText`, `isNegativeAmount`, `TransactionIcon`, `TransactionContent`, `TransactionAmount`, `TransactionStatus`, `TransactionDetail`. Keep original per-type emoji icons `aria-hidden`, not SVG replacement. Don’t over-extract.
- **FilterTabs:** `items`, `getBalanceFilterItems`, `activeFilter`, `onFilterChange`, `aria-pressed`. `FilterTab`, `FilterTabList`, `useFilterItems`, `getFilterValue`, `isActive`. Preserve page reset + filters + Phase-8 `dateRange`.
- **ThemeToggle:** `theme`, `setTheme`, `resolved`, `isDark`, `label`, `nextTheme`, `cycleTheme`, `MOON_ICON`, `SUN_ICON`. `ThemeContext` `applyTheme`, `matchMedia`, `transaction-theme`, `light/dark/system`. Keep top-right; don’t change semantics; Phase 8 placement only.
- **ErrorBoundary:** `error`, `componentDidCatch`, `onRetry`, retry.

## Folder convention

```text
ComponentName/
  ComponentName.tsx
  ComponentName.module.css
  hooks/
    useThing.ts
    tests/useThing.test.ts
  utils/
    thing.ts
    tests/thing.test.ts
  tests/
    ComponentName.test.tsx
```

Component-local hooks/utils → component `hooks/` / `utils/`; reusable → `frontend/src/hooks`, `frontend/src/utils`. **Every moved pure function + extracted hook + moved component gets tests.** Move existing tests to `tests/`, preserve test names + assertions. CSS variables in `App.css`. No unrelated formatting. No `.todo`, `.only`, `.skip`.

## Acceptance

- No behavior/visual changes except requested CSS-var mapping + structural extraction; DOM, keyboard, responsive, rendered CSS checked.
- Hardcoded numeric `font-size`, `gap`, `margin*` replaced with `var(...)` where practical; tokens used not created unused.
- `BalanceOverview` rendering + composition; `Pagination`, `ResultCount`, `useLiveMessage`, optional `useBalanceOverview`, `usePagination`, `useSkeletonVisibility`, `useClampedPage`, `useSelectedTransaction`, `useFiltersAndResultCount`.
- `TransactionCardSkeleton`, `DetailRow` standalone + tests.
- Preserve pagination + result-count + skeletons + cached-query `500ms`, `staleTime=5m`, `gcTime=30m`; no test weakening.
- `cd frontend && npm test`, `cd frontend && npm run build`, `npx tsc --noEmit`, `git diff --check`; backend only if run separately.
- Browser + axe + keyboard + screen reader + contrast + light/dark + reduced-motion + forced-colors + 320px + 200% zoom + reflow only claimed if run. WCAG 2.2 AA target.

## Stop / ambiguities
No implementation. `ResultCount` + `Pagination` ownership; `usePagination` duplication; `DetailRow` CSS; which hooks are worthwhile; `BalanceOverview` “all functions” includes React hooks which can’t literally move to `utils`. No invented verification.
