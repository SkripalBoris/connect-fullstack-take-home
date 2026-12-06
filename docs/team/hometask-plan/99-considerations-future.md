# 99 — Considerations + future improvements

**Doc itself IS committed in `0-docs`; the future-improvement *items* are NOT committed to.** Discuss **after implementation**. Provisional; evidence; no invented facts. **No app edits now.** 

## Considerations (trade-offs recorded; not all must be resolved)
- **Pagination:** offset vs keyset; **offset drift** (webhook inserts/update `fulfilmentDate`); `countQuery` cost; NULL `fulfilmentDate` ordering + policy; total count vs `hasMore`; reset-on-filter; **closing-balance semantics** (server-side vs relabel vs page-local-rejected); filters + paging; explicit controls vs scroll. 
- **Upsert:** `(transactionType,sourceId)` vs `(supplierId,transactionType,sourceId)`; **UNIQUE only after dedupe + concurrency**; null `sourceId`; supplier move; `referenceType`; `@Valid`/`@ControllerAdvice`; idempotency; type-casing. 
- **Closing balance:** server-side vs page-local-rejected; filters/`toDate` change sums; split dates; page boundary. 
- **Frontend data:** `isError`+`??[]` silent blank; no error boundary; `useQuery` vs `useInfiniteQuery`; stale `selectedTransaction`; id-selection; no `currency` in DTO; hardcoded EUR; `null` date. 
- **A11y:** measured contrast; SR verification; keyboard; dialog; `aria-live`; reduced-motion; forced-colors; no-JS; reflow. 
- **Testing:** no test weakening; not-green-if-can't-verify; relative seed dates; `sql.init always`+`DB_CLOSE_DELAY=-1`; unique test DB; fixed clock; Playwright optional; **per-phase QA+reviewer+address-comments** + critic. 
- **Ops:** Vite `--host` (`[::1]`-only); CORS `localhost:5173`(-only); `ERR_EMPTY_RESPONSE`; H2 in-mem reseed; `localhost` vs `127.0.0.1`; port 8080/5173; no `.env*`. 
- **Process:** no app edits by orchestrator; no orchestrator shell; no mutating git; no self-escalation; no push; `docs/team`; sign-off gates; cap 3–4; one backend. 

## Future improvements (not committed; reviewable later)
1. **Keyset/cursor pagination** `(fulfilmentDate,id)` for drift/scale (String-UUID/NULL caveats) + honest no-total. 
2. **Server-side closing/running balance** field per transaction + per-date balance. 
3. **Slim list payload + on-demand full detail:** `GET /api/suppliers/{supplierId}/transactions/{id}`; slim `TransactionEntryDto`; id-based selection; panel loading/error; **supplier scope**; **`id` String UUID**; **mind closing-balance fields**. (Noted in phase-3.) 
4. **Richer DTO:** `currency`,`sourceId`,`referenceType`,`taxAmount`,`payAtVenue`,`created`,`updated`,`paymentMethod`,`referenceId`; F9 currency from data. 
5. **Validation + error contract:** `spring-boot-starter-validation`, `@Valid`, `@ControllerAdvice`, 4xx; `referenceType` mapping; null/blank handling; type-casing. 
6. **DB hardening:** `UNIQUE(transaction_type,source_id)` (+supplier) after dedupe; `fulfilmentDate` nullability decision; migration tooling; note stale `data.sql` '33'→32. 
7. **Frontend UX:** error boundary; retry; empty/error; `aria-live`; focus; skeleton; `prefers-reduced-motion`; `color-scheme`; i18n + `lang`; `<time>`; **paddings**; responsive. 
8. **Testing:** Playwright e2e; contrast/axe in CI; SR manual checklist; snapshot only supplemental. 
9. **Performance:** composite index; paging; slim payload; avoid over-fetch; query caching/`placeholderData`. 
10. **Operational:** Vite `server.host`; CORS both origins; restart hygiene; no secrets; CI. 

## Sign-offs + still-provisional
**U1** partial (offset+metadata + controls confirmed; rest provisional); **U2** pending; **U3** pending; **T4 scope** pending; **no branch before approval.** Unknowns flagged (`schema.sql` nullability; unmeasured contrast; full `package.json`; no invented facts). 
