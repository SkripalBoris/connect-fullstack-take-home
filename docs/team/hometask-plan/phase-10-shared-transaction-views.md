# Phase 10 — URL-backed list filters

**Branch:** `shared-view`. **Scope:** frontend URL state for list filters + tests. **No backend/schema changes.**

## Goal

Make the transaction list state shareable/bookmarkable via URL, so page, tab, date range, and multi-select filters can be restored from a link.

## URL contract

- Canonical list route: `/` (single-page app). Unknown paths redirect to `/` while preserving the query string.
- Query parameters:
  - `page` — zero-based page index (default `0`).
  - `tab` — `all` (default), `sales`, `balance_payments`, `payouts`, `other`.
  - `fromDate`, `toDate` — local `YYYY-MM-DD` dates (no UTC timestamp serialization).
  - `status` — repeated `TransactionStatus` values.
  - `customerType` — repeated `NEW`/`CURRENT` values.
- Empty status/customer selections mean **All** and are omitted. Repeated values preserve multi-select state.
- Defaults are omitted from generated URLs (`removeDefaultsFromUrl`).
- Browser Back/Forward restores prior list state (`push` history updates).
- Tab, date range, or filter changes reset `page` to `0`.
- Transient UI state (e.g. filter drawer open/closed, selected transaction detail panel) stays out of the URL.

## Frontend

- Add `frontend/src/utils/sharedViewParams.ts` (`use-query-params` config) and `frontend/src/hooks/useSharedTransactionView.ts` as the URL-backed state source.
- Wrap the app with `BrowserRouter` + `QueryParamProvider` (`ReactRouter6Adapter`) in `frontend/src/main.tsx`.
- `BalanceOverview` reads/writes list state through `useSharedTransactionView` (no local state for page/tab/date/filters). Selected transaction details remain local UI state (no URL/detail preload).

## Tests

- `frontend/src/hooks/tests/useSharedTransactionView.test.tsx`: restores page/tab/local dates/repeated filters from URL; resets page on tab/date/filter changes; normalizes invalid page/dates safely.
- `frontend/src/components/BalanceOverview/tests/BalanceOverview.test.tsx`: reads list state from URL and passes URL-derived state to `useTransactions`.

## Verification

```sh
cd frontend && npm test
cd frontend && npm run build
git diff --check
```

Browser/manual smoke (not claimed unless run): direct shared URL load, Back/Forward, invalid date/page params.
