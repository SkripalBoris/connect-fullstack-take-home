# Phase 8 — date range picker

**Plan only. No app-code edits.** Baseline after completed + verified Phase 7 `refactor/frontend-structure-css`.  
**Branch:** `feature/date-range-picker`.  
**Scope:** optional inclusive date range; client + server contract; separate branch. No implementation in this plan.  
**Constraints:** no push; no test weakening; no `.gitignore`, `.env*`, `opencode.json*`, `.opencode/**`, policy, schema/migration; no invented verification. Reuse Phase-7 CSS vars + component/test conventions. No purple redesign.

## Library + dependency

**React Day Picker** (`react-day-picker`) is **not currently in `frontend/package.json`.** Phase 8 adds dependency + lockfile after checking current version + React 18 + `DateRange` type + styling + accessibility.  
Use `mode="range"`; don’t substitute `<input type="date">`; no dependency added now. Browser `<input type="date">`, native accessibility, calendar styling, `react-day-picker` version, `DateRange` type checked at implementation. `@testing-library/react`, `@testing-library/user-event`, Vitest already present.

## Product requirements

- `DateRangePicker` **right side next to title**.
- `ThemeToggle` **very top-right corner**. Currently `ThemeToggle` sits inside `BalanceOverview .header`. Restructure `App` `.app` + `.appHeader`, `BalanceOverview .header`, `.titleBlock`, `.title`, `.dateRange`, `.themeToggle`. 
- Place title + `DateRangePicker` on left/right split in `.header`; `ThemeToggle` at app top-right; responsive at 320px; preserve heading + filters + result-count order. 
- **Empty by default:** `EMPTY_DATE_RANGE = { from: undefined, to: undefined }`. No `new Date()`, today, `CURRENT_DATE`, implicit `toDate`. Display “Pick a date range”, “Start date / End date”, or equivalent; verify no today inserted. Clear returns empty; empty sends no `fromDate`,`toDate`.
- **Persist across filters:** `dateRange` independent of `filter`. `handleFilterChange` resets `page=0`, leaves `dateRange`. Result-count + filter + pagination + detail + error + retry don’t clear. Filter reset only `page`. No range reset on `refetch`. `handleDateRangeChange`, `setPage(0)`, set `dateRange`. Supplier change reset if applicable.
- **Semantic name:** `Date range`. Trigger + popover/dialog `aria-label`, `aria-expanded`, `aria-controls`, `aria-haspopup`, `aria-describedby`, keyboard instructions, Escape + focus restoration; optional `Clear`. No modal requirement. Keep `TransactionDetails` side panel semantics separate. Verify React Day Picker own a11y; don’t invent SR/axe.
- **Range semantics:** inclusive `fromDate`, `toDate`, `YYYY-MM-DD`, `LocalDate`. `fromDate`, `toDate` optional. `formatDateRange`, `serializeLocalDate`, `EMPTY_DATE_RANGE`, `isDateRangeEmpty`, `normalizeDateRange`, `getRangeQueryParams`, `getDateRangeLabel`. 
- **Local timezone:** don’t `toISOString()`. Serialize local calendar date `YYYY-MM-DD`; format + send without UTC shift. 
- **Partial selection:** recommended send whichever endpoint is selected, matching backend inclusive `fromDate` + `toDate`, no invented `fromDate=toDate`. `fromDate` only `toDate` empty sends `fromDate`; `toDate` only `fromDate` empty sends `toDate`. Alternative wait until both selected must be explicitly chosen + tested. 
- **Invalid range:** `fromDate > toDate`. Current server returns empty. Recommend client prevent + server `400`; only implement server rejection after user confirmation. `fromDate`/`toDate` invalid `YYYY-MM-DD` `400`. Clamp/reorder/reject invalid; don’t silently clear. `toDate >= fromDate` if clamping. 
- **Null `fulfilmentDate`:** excluded whenever `fromDate` or `toDate` is set; included with no date filters. Preserve. 
- `page`, `size`, `totalElements`, `totalPages`, `transactions`, `page>=0`, `resultCount`, pagination, `staleTime`, `gcTime`, `isPlaceholderData`, `keepPreviousData`, `showSlowFetching`, `SKELETON_DELAY_MS=500`, `SKELETON_COUNT=3`, `aria-busy`, `aria-live`, cached no skeleton. 

## Client changes

### Component `DateRangePicker`
`frontend/src/components/DateRangePicker/DateRangePicker.tsx`, `.module.css`, `tests/`.  
- `value` `DateRange`, `onChange`, `onClear`, `placeholder`, `label="Date range"`, `min`, `max`, `disabled`, `id`. 
- `useDateRange`, `formatDateRange`, `serializeLocalDate`, `normalizeDateRange`, `getRangeQueryParams`, `onRangeChange`, `resetDateRange`, `isDateRangeEmpty`. Pure utils + tests if extracted. 
- keyboard + SR + focus + light/dark + reduced motion; responsive + no horizontal overflow; CSS vars. 

### `BalanceOverview`
- `dateRange`, `handleDateRangeChange`, `setPage(0)`, preserve across `FilterTabs`, `ResultCount`, `Pagination`, `TransactionDetails`, error + retry. 
- `filter`, `resultCount`, `page`, `selectedTransactionId`, `showSlowFetching`, `isFetchingUncached`, `showSkeleton`. 
- `handleFilterChange`, `handleResultCountChange`, `goToPage`, `goToPreviousPage`, `goToNextPage`, `handleRetry`, `handleCloseDetails`, `handleTransactionClick`. 
- `liveMessage`, `totalPages`, `totalElements`, `pageSize`, `currentPage`, `visibleCount`, `isPrevDisabled`, `isNextDisabled`, `paginationWindow`. 

### API `fetchTransactions`
- `fromDate`, `toDate`; `params.set('fromDate',...)`, `params.set('toDate',...)` only nonempty. `page`, `size`, `type`, `status`, `fromDate`, `toDate`, `signal`. 
- `size=10|20|all`, `size` query, `resultCount`, `page=0`. 

### `useTransactions`
- `resultCount`, `fromDate?`, `toDate?`, or `dateRange`. Recommended `dateRange`, serialized `fromDate`,`toDate`. 
- Query key `['transactions',supplierId,filter,page,resultCount,fromDate,toDate]`. 
- `rootQueryKey = ['transactions',supplierId]`. 
- `totalElementsQueryKey = ['transactions-total',supplierId,filter,fromDate,toDate]`. 
- `queryClient`, `hashKey`, `removeQueries`, `setQueryData`, `getQueryData`, `invalidateQueries`, `staleTime`, `gcTime`, `placeholderData=keepPreviousData`, `refetchOnWindowFocus=false`. 
- `previousTotalElements` compare `response.totalElements`. If changed, `removeQueries({queryKey:rootQueryKey,predicate: cachedQuery => cachedQuery.queryHash !== currentQueryHash})`; current query remains; `setQueryData(totalElementsQueryKey,response.totalElements)`. 
- Total key no stale cross-range `totalElements`. Date + filter + supplier + result-count + page handling correct. 

## Server changes + verification

### Verified current backend

`TransactionController.listTransactions` already accepts optional `@DateTimeFormat(iso=ISO.DATE) LocalDate fromDate`, `toDate`.  
`TransactionService.listTransactions` passes `fromDate`,`toDate`.  
`TransactionRepository.findTransactions` + `findAllMatching` + `countQuery` all apply inclusive `t.fulfilmentDate >= :fromDate`, `t.fulfilmentDate <= :toDate`.  
`Sort.by("fulfilmentDate").descending().and(Sort.by("id").descending())`.  
**No new server query parameter, endpoint restriction, schema change, or server query logic is needed.** Existing endpoints only require additional contract tests unless verification reveals a bug. `size`, `page`, `Page`, `Pageable`, `PageRequest`, `TransactionListResponse`, `TransactionEntryDto`, `closingBalance`. 

### Add backend controller/service/repository tests

- `fromDate` + `toDate` empty; `fromDate` only; `toDate` only; inclusive both + range + filters; `page`, `size=10`, `size=20`, `size=all`; `page>=0`; `totalElements`, `totalPages`; `transactions`; stable ordering. 
- `fromDate`,`toDate`, inclusive `fromDate=toDate`, inclusive endpoints, exclusive outside, `fromDate` + `toDate`, null `fulfilmentDate`. 
- `fromDate`,`toDate` invalid date `400`; `fromDate > toDate` policy test. 
- Type + status + `size` + `closingBalance` + `totalElements`. 
- No test weakening; no test `.todo`, `.only`, `.skip`. 

### `closingBalance`

Server-authoritative per transaction. Semantic **full FILTERED**, not full-account, not page-local. `PAYIN` + `PAYOUT` reduce; `ORDER` adds; `FAILED` `PAYOUT` no impact. `balanceImpact`, `running`, `runningBalances`, chronological `findAllMatching`, `getClosingBalancesByDate`.  
Date range extends currently supplied `fromDate`,`toDate`; `repository.findAllMatching(... fromDate,toDate...)`. `closingBalance` recomputed over supplier + type + status + **inclusive date range** + other active filters, not page local; earlier transactions outside range don’t contribute. `totalElements`, `totalPages`, `page`, `size`, `transactions` match filtered set. Day-split across pages + full filtered set correct; no restating as page-local. Frontend `getClosingBalancesByDate`, not `computeClosingBalances`. 

### Backend invariants

`Paid should be processed as negative, this is correct`; `Payin` corrected to `PAYIN`. Failed payout no impact. Failed `PAYOUT` vs `FAILED PAYOUT`. No `UNIQUE`, no supplier changes, no schema, no `@Valid`, no `@ControllerAdvice`, no `referenceType`, no `currency`, no `sourceId`, no `findBySourceId`, no `getClosingBalancesByDate` changes. Upsert `(transactionType,sourceId)`. 

## Verification

```sh
cd frontend && npm test
cd frontend && npm run build
npx tsc --noEmit
cd backend && sh mvnw -B test   # or ./mvnw test
git diff --check
```

- FE + BE tests + build + typecheck. No test weakening. No browser/SR/axe/contrast/keyboard/zoom/light/dark/reduced-motion claims unless run. WCAG 2.2 AA target. 
- Browser checks: empty + partial + full + clear + filters + range + result count + pagination + responsive + top-right + theme + responsive + keyboard + SR + axe. 
- No commit/push in this plan. 

## Stop conditions / ambiguities
1. `react-day-picker` version/styles. 
2. `DateRange` serialization + timezone + incomplete + inverted ranges. 
3. `fromDate`/`toDate` partial + `fromDate > toDate`. 
4. `DateRangePicker` `Clear`, `min`, `max`, `disabled`, `placeholder`. 
5. `ThemeToggle` + title + `DateRangePicker` narrow-screen arrangement. 
6. Whether `totalElements` invalidation should `removeQueries` across filters or only current date range; current policy removes other cached transaction queries. 
7. Whether range persists across supplier changes; no evidence currently. 
8. Inverted range `400` requires user confirmation; otherwise current server returns empty. 
9. Session vs `localStorage` persistence requested only **across filters**, not reload; don’t persist `dateRange` to local storage. 
10. No backend logic change in Phase 8 unless tests reveal issue.
