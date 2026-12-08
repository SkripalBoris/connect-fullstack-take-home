# 01 — Project overview + tasks + found issues

**Status:** plan-only; evidence-backed; provisional ≠ decided. No app edits; no push; no new deps.

## Project overview
Take-home monorepo `/workspaces/connect-fullstack-take-home`. **Backend** Spring Boot **3.3.5** / **Java 21** `com.challenge:transactions`, `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, **H2 in-memory** (`jdbc:h2:mem:transactions`, `DB_CLOSE_DELAY=-1`, `ddl-auto=none`, `spring.sql.init.mode=always`, port 8080, H2 console, `schema.sql`+`data.sql`, CORS `http://localhost:5173`, **no `@Valid`, no `@ControllerAdvice`, no validation starter, no `spring-boot-starter-test`, no CI test job** `.gitlab-ci.yml`). **13 main sources.** **Frontend** React **18** + TS + Vite + **TanStack Query v5** + CSS Modules; `tsc && vite build`; **no test runner**; `SUPPLIER_ID=1001`; **no `index.css`**; `lang=en`; `npm run dev` **Vite `[::1]`-only unless `--host`**; proxy `/api`→`localhost:8080`. **Dependencies installed + builds verified** (Maven wrapper 3.9.9 + Java 21.0.13 compile; `npm ci`+`npm run build`); **no tests**. 

**Core domain:** `Transaction` (`@Id String` UUID, `@PrePersist`/`@PreUpdate`, **nullable `fulfilmentDate`**, no `UNIQUE source_id`); `TransactionType` ORDER/PAYIN/PAYOUT/OTHER; `TransactionStatus` (COMPLETED/CANCELLED/FAILED/PAID/REFUNDED…); `ReferenceType`; DTOs `TransactionEntryDto`(12; **no currency/sourceId/referenceType/tax**; nullable date), `TransactionListResponse{transactions}`, `WebhookEventDto`(16; **no `referenceType`**, no validation, primitive bools); `GET /api/suppliers/{id}/transactions` (filters `type/status/fromDate/toDate` inclusive, `ORDER BY fulfilmentDate DESC,id DESC`, **unpaged today**); `POST /api/webhooks/transactions`→201. **Seed: 32 rows supplier 1001 sourceIds '1'..'32' unique** (stale `data.sql` '33'; README ~30; `CURRENT_DATE - N`); no PAYIN seed; `referenceId` not unique. **Current UI** (no a11y, no error state, page-local balance `computeClosingBalances(running=0)`, clickable divs, `formatCurrency` hardcoded EUR/en-IE, `formatDate`, `Today/Yesterday`, raw ISO, `SUPPLIER_ID=1001`).

## Original 4 tasks (T1–T4) vs execution order
Original ask: **T1** pagination; **T2** find & fix deliberate **webhook-upsert** bug; **T3** add highest-value **tests**; **T4** **UX & accessibility audit + fix**. **Scope retained.** **Execution order renumbered (user):** **1 add tests → 2 fix bug + tests → 3 pagination + tests → 4 UI+UX+a11y + tests.** See phase docs.

## Found issues (verified; provisional; not invented)
### Backend
- **T2 deliberate bug:** `TransactionService.java:42-44` `repository.findBySourceId(...).orElseGet(Transaction::new)`; **only `sourceId`**; `setTransactionType :46`; **`sourceId` scoped per originating system + transaction type** (ORDER+PAYOUT can share) → **cross-type collision overwrites wrong row**; `supplierId` unscoped; null `sourceId`→duplicates/`IncorrectResultSizeDataAccess`; **`referenceType` never set** (not in DTO); `schema.sql` PK `id` only **no UNIQUE**; seed unique (latent). `@Id String`. 
- `TransactionType.valueOf :40`, `TransactionStatus.valueOf :52`, `LocalDate.parse :59` **uncaught→500**; **no `@Valid`**; **no `@ControllerAdvice`**; **no validation starter**. Webhook `POST`→201 no body; `payAtVenue/newCustomer` primitive default false; null BigDecimals; `referenceType` gap. 
- **Pagination absent**; `TransactionListResponse.transactions` bare; **`fulfilmentDate` nullable** + emitted `null` + frontend types `string` + `formatDate(null)`→Invalid Date + null map key + **null excluded when date filter set**; `@PrePersist/@PreUpdate`. 
- **Closing balance not page-local:** `computeClosingBalances(running=0)` response-scoped. 
- **Ordering** `fulfilmentDate DESC,id DESC` + `schema.sql` index `(fulfilment_date DESC,id DESC)` + `supplier_id`; **no count query today**. 
### Frontend
- **No semantic/keyboard controls; zero `aria-*`/`role`/`<button>`/`tabIndex`/`:focus`/`@media`**; clickable `<div>` tabs/cards + `<span>` close + `<p>` title; no `<form>`; no landmarks/h1/h2; no `index.css`. 
- **No loading/error/empty/live states; no retry; no `isError`; `??[]`; no error boundary** → **silent blank** (`ERR_EMPTY_RESPONSE`-class or API error); `isLoading` only. 
- **Dialog no `role=dialog`/`aria-modal`/label; no focus move/trap/restore; background focusable**; **Escape exists** (`TransactionDetails.tsx:16-22`); **stale `selectedTransaction` object**. 
- **F6 pagination coupling** + **F9 contract** + **paddings** (F12). 
- **No silent `isError`** + no `currency` in DTO + hardcoded EUR/en-IE + `Today/Yesterday` + `en-GB` + raw ISO + `<time>` absent + `formatDate(null)`. 
- **Contrast** `#999`≈2.85/2.6; tab border; **not measured**; schedule. 
- **`npm run dev` IPv6 `[::1]`-only** (+`--host`); **CORS `localhost:5173`-only**; **no `ERR_EMPTY_RESPONSE` handling**. 
### Tests/CI
**No tests** both; **no test starter**; **no frontend runner**; **no CI test job**; `tsc` only; **relative seed dates**; `sql.init always`+`DB_CLOSE_DELAY=-1` multi-context; no fixed clock; no test profile; **tests can't verify if can't run; no test weakening.** 

## F1–F14 (Task 4; evidence; classified; triaged; contrast **not measured**; not invented)
F1 keyboard/native buttons; F2 dialog/focus; F3 states/`aria-live`/error/empty/no `??[]`; F4 tabs semantics + `.active` CSS; F5 structure/landmarks/lists/headings/`<time>`; **F6 paging/closing-balance/stale selection → contract-affecting phase-3**; F7 contrast **schedule measurement**; F8 truncation; **F9 i18n/currency → contract-affecting shared DTO**; F10 color-only negative; F11 emoji `aria-hidden`; **F12 paddings/target≥24/reflow/noscript/`@media`**; F13 null-date→Invalid Date + `??[]`; F14 color-scheme/forced-colors; reduced-motion N/A. Positives preserved. **Full table in `phase-4`.**

## Operational notes (not app decisions)
**Backend** `cd backend && sh mvnw spring-boot:run`; **frontend** `npm ci && npm run dev -- --host` → `http://localhost:5173`; **H2 in-mem reseeds; nothing persisted; no `.env*`; CORS `localhost:5173`; no push; `opencode.json`/`.opencode`/`policies` untouched; `docs/team` writes only.** Port notes + **`ERR_EMPTY_RESPONSE`** not part of app. 

## Unknown / provisional
`schema.sql` `fulfilment_date` NOT NULL?; full `package.json`; unmeasured contrast; **no app facts invented**; contrast not measured; can't verify own permission flip. (See `99`.)
