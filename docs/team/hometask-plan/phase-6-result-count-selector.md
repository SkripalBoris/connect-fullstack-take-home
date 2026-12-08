# Phase 6 — Number-of-results selector

**Branch:** `6-result-count-selector`
**Requested:** selector below filters; options **10**, **20**, **all**; implement client + server; new branch; no push.
**Scope:** result count only; no unrelated redesign or query changes. QA deprioritized by user; still run available test/build checks.

**Current outcome:** The result-count selector and `size=20|all` request support have since been removed to satisfy the README's strict maximum of 10 transactions per response. Page navigation remains the way to access the complete result set. Skeleton loading and pagination behavior remain.

## Additional requested scope

- **Number-of-results control:** `Number of results`; values **10**, **20**, **all**; default **10**; aligned right; slightly reduced label + control size; responsive/focus preserved.
- **Initial + slow pagination loading:** replace plain loading text with **3 decorative skeleton transaction cards**. Initial `isLoading` shows immediately. Non-initial `isFetching` shows skeletons only after **500ms** without response; faster responses switch directly between current + returned states. Hide previous results only while skeleton is shown. Card-like icon/content/amount/badge placeholders; `aria-hidden`; no shimmer under `prefers-reduced-motion`; keep `aria-busy`, existing sr-only `aria-live`; no skeleton announcements; no change to empty/error/data states when idle.

## Current state

- Filters are `FilterTabs`; pagination follows results; current `page`, server `size=10`.
- `BalanceOverview` `page`, `filter`; `useTransactions(supplierId, filter, page)`.
- `fetchTransactions` sends `page`; server `GET /api/suppliers/{supplierId}/transactions`.
- API response `transactions`, `page`, `size`, `totalElements`, `totalPages`; preserve shape + `page >= 0`.
- Current ordering `fulfilmentDate DESC, id DESC`; filters inclusive; `closingBalance` server-authoritative over FULL FILTERED set.
- Phase-5 refactoring committed on `5-cleanup-refactor`; this branch starts from it.

## Client plan

- `TransactionResultCount = 10 | 20 | 'all'`; default `10`.
- `resultCount` state in `BalanceOverview`, placed after filters.
- Label `Number of results`; select options rendered `10`, `20`, `all`.
- Change result count resets `page=0`; filter changes already reset page.
- `useTransactions(..., page, resultCount)`; query key includes result count.
- `fetchTransactions(..., size: resultCount)` sends query `size=10|20|all`.
- Pagination renders only when `totalPages > 1`; `all` normally `totalPages=1`.
- `pageSize` display uses server `size`, not `resultCount`, while `page` reset on change.
- No infinite scroll; explicit page controls retained. No invented per-page `size=0`.

## Server plan

- `GET` query optional `size`, default `"10"`; allowed `"10"`, `"20"`, `"all"`; invalid size `400`.
- Preserve optional filters + inclusive `fromDate`/`toDate`, `type`, `status`, `page`, `page >= 0`.
- Numeric `size=10|20`: `PageRequest.of(page, size, sort)`, `Page` count query, `totalElements`, `totalPages`, output `size=size`.
- `size=all`: one page, `page=0`, all matching filtered transactions, same sort; output `size=transactions.size()`, `page=0`, `totalPages=1` when nonempty / `0` when empty, `totalElements=matchingCount`.
- Closing balances unchanged: `repository.findAllMatching(...)` chronological; `runningBalances`; `PAYIN` + `PAYOUT` reduce; `ORDER` adds; `FAILED` `PAYOUT` no impact; per-transaction `closingBalance` not page-local; full filtered set.
- Keep `findTransactions`, `countQuery`, `Pageable`, `Page`; `sort=fulfilmentDate DESC,id DESC`.
- Preserve existing 10-default callers through overload or default service `size="10"`; no schema change.
- Validation error uses existing `GlobalExceptionHandler` `IllegalArgumentException -> 400`.

## File ownership

- Frontend worker: `frontend/src/components/BalanceOverview/BalanceOverview.tsx`, `.module.css`, tests; `frontend/src/components/FilterTabs` only if needed (not planned); `frontend/src/hooks/useTransactions.ts`, tests; `frontend/src/api/transactions.ts`, tests; `frontend/src/types/transaction.ts`.
- Backend worker: `backend/src/main/java/com/challenge/transactions/controller/TransactionController.java`, `service/TransactionService.java`, `dto/TransactionListResponse.java`, `repository/TransactionRepository.java` (comment-only if touched); backend tests. No shared app file edits by orchestrator.
- Docs: this plan.

## Cache + pagination

- React Query `staleTime` **5 minutes**; `gcTime` **30 minutes**; `keepPreviousData`; `refetchOnWindowFocus=false`.
- Cached query key responses render without skeleton (`isPlaceholderData=false`); cached pages need no new loader.
- Separate `transactions-total` key per supplier/filter. When returned `totalElements` differs from previous total, `removeQueries` drops other cached transaction pages; current query remains; `setQueryData` stores new total.
- Pagination page numbers: **max 5 + first + last**, `'ellipsis'`, sliding current window, no duplicates, `aria-hidden` ellipses, explicit page buttons + `aria-current`, no infinite scroll. No other pagination changes.

## Tests

- Frontend selector visible below filters; options `10`, `20`, `all`; `10` default; choose `20` / `all`; page reset; filter + result-count reset; `size` query key + URL; default `10`; no test weakening.
- Backend size `10`, `20`, `all`, invalid values; `all` full matching + filters + ordering + metadata; `size=20`; `page` boundaries; closing balance unchanged; numeric `size` not page-local; `page=-1`; default `10`.
- Verify no test `.todo`, `.only`, `.skip`; no test removals.

## Verification

```sh
cd frontend && npm test
cd frontend && npm run build
cd backend && sh mvnw -B test   # or ./mvnw test
git diff --check
```

No browser / screen-reader / axe claims unless separately run. Build uses existing TypeScript `tsc`.

### Actual verification

- Frontend: **16 test files / 145 tests passed**; `npm run build`.
- Backend: **47 tests passed**.
- `git diff --check`.
- No test cases/assertions removed or weakened; additive tests + call-shape updates for `size`.
- No browser / screen-reader / axe verification run.
