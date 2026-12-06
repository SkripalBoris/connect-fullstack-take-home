# Phase 2 — fix deliberate webhook-upsert bug + update tests

**Branch:** `2-fix-webhook-upsert` (off `1b-add-frontend-tests`; no `team/`; no push). **Original task:** T2. **Provisional; U2 sign-off.**

## Goal
Fix the **deliberate logical bug** in webhook upsert + **update/add tests**; keep phase-1 baseline green. 

## The bug (evidence)
`TransactionService.java:42-44` `repository.findBySourceId(...).orElseGet(Transaction::new)`; **only `sourceId`**; `setTransactionType :46`; `TransactionType.valueOf :40`, `TransactionStatus.valueOf :52`, `LocalDate.parse :59` uncaught; `save :63`; not setting `referenceType/id/created/updated`; `supplierId` unscoped; `TransactionRepository.java:35 findBySourceId`; `@Id String`, `@PrePersist/@PreUpdate :86-98`; `schema.sql` PK id only **no UNIQUE source_id**; `WebhookController.java:25-29` POST no `@Valid`→201; `WebhookEventDto` no `referenceType`, no validation; **no `@ControllerAdvice`→500**; null sourceId→duplicate/`IncorrectResultSize`. **Clue:** `sourceId` scoped per originating system + **transaction type**; ORDER+PAYOUT share `sourceId`. Seed sourceIds unique `'1'..'32'`→**latent**; `referenceId` not safe. 

## Fix (U2; provisional recommendation; sign-off)
- **Key `(transactionType, sourceId)`**; `findByTransactionTypeAndSourceId(type,sourceId)`; parse type before query; rest unchanged; preserve `id/created`, bump `updated`. 
- **+ supplier consistency** recommended + optional `supplierId` scope; reject mismatch; don't silently move across suppliers. 
- **`UNIQUE(transaction_type, source_id)`** (+supplier?) **only after verifying no duplicates + dedupe migration**; **concurrency `DataIntegrityViolationException`→retry-update**. 
- **null `sourceId` policy**; type-casing; **`referenceType` map in/out** (add DTO; provisional). 
- **`@Valid`+`@ControllerAdvice`+4xx → separate stretch** (not blocker). Webhook contract `POST`,201,no-body preserved. 

## Regression test (must fail pre / pass post)
Same `sourceId`, **different `transactionType`→2 distinct rows, ORDER unchanged**; same-type→update not insert; supplier; null; **idempotent replay**; `created/id` stable `updated` bumped; rest unchanged. 

## Subagent launch strategy (+ per-phase review gate)
- **ONE `team/backend-java`** (`TransactionService`,`TransactionRepository`,`schema.sql`,`Webhook*`,tests; no app-code outside scope; no second backend); update phase-1 tests. No frontend app change (maybe test updates). 
- **PER-PHASE GATE:** after implementation launch **`team/qa` + `team/reviewer`**; verify repro test + no regressions; **address comments**; re-run; **not green if can't verify**; no test weakening; **critic-last**. 
- **Envelope both ways.** cap 3–4. 

## Acceptance
Bug fixed; repro passes; baseline green; key + uniqueness + null + concurrency decisions recorded; honest. 

## LOC ~90–230. 
## Risks
concurrency; existing dupes break UNIQUE; null; 500; supplier move; type case; `referenceType`. 
