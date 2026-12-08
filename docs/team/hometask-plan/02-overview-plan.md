# 02 — Overview plan

**Plan-only.** Provisional ≠ decided. No app edits; no push; no new deps without user. Original T1–T4 scope retained; **execution order renumbered (user)**.

## Ordering
`0-docs → 1a-add-backend-tests → 1b-add-frontend-tests → 2-fix-webhook-upsert → 3-add-pagination → 4-fix-ui-ux-a11y`. 
- **Step 0** **docs-only** `0-docs`: commit `docs/team/hometask-plan/**`; no app code/config/`.env`/deps; reviewer+QA+address; then phases. 
- **Step 1** add tests to existing code (scaffolding + baseline; no feature change; **U3**). 
- **Step 2** fix deliberate T2 bug + update tests; keep baseline green (**U2**); contracts stable. 
- **Step 3** add pagination + update tests (**U1**; offset+metadata confirmed + explicit controls confirmed; size10/null/balance/filters/index provisional; shared-DTO serialized; freeze contract). 
- **Step 4** fix UI+UX+a11y + update tests (F1–F14 + paddings; F6/F9 against frozen contracts; contrast measured; no regressions). 
- **One backend worker/module**; backend∥frontend only **file-disjoint**; **serialize shared DTO** (`Transaction*Dto`,`TransactionListResponse`,`types/transaction.ts`,`schema.sql`,`balanceUtils`,`BalanceOverview`); **never two workers same file**; **cap 3–4**.

## Stacked branches (no `team/`; no push; keep; **no branch before sign-off**; plan not inside task branches; orchestrator no mutating git)
| Order | Branch | Parent | Contains |
|---|---|---|---|
| 0 | `0-docs` | `main` | **docs-only** `docs/team/hometask-plan/**`; no app/config/`.env`/CI/deps; reviewer+QA+address; then phases |
| 1a | `1a-add-backend-tests` | `0-docs` | **backend** scaffolding + baseline; `spring-boot-starter-test` +CI; no feature |
| 1b | `1b-add-frontend-tests` | `1a-add-backend-tests` | **frontend** scaffolding + baseline; Vitest/TL/user-event/jsdom +CI; no feature |
| 2 | `2-fix-webhook-upsert` | `1b-add-frontend-tests` | T2 key fix + tests (U2) |
| 3 | `3-add-pagination` | `2-fix-webhook-upsert` | T1 pagination + tests (U1) |
| 4 | `4-fix-ui-ux-a11y` | `3-add-pagination` | T4 UI/UX/a11y + tests |
```sh
git switch -c 0-docs main
git switch -c 1a-add-backend-tests 0-docs
git switch -c 1b-add-frontend-tests 1a-add-backend-tests
git switch -c 2-fix-webhook-upsert 1b-add-frontend-tests
git switch -c 3-add-pagination 2-fix-webhook-upsert
git switch -c 4-fix-ui-ux-a11y 3-add-pagination
git diff <parent>...<branch> ; # rebase after review; no push
```

## Phase → subagent model (every phase; incl. per-phase review gate)
**scout**(read-only; nested max2 one-at-a-time; `waiting`+`pending:scout`, don't finalize until integrated) → **planner**(read-only) → **implement: ONE `team/backend-java` + `team/frontend` (disjoint; serialize shared; no 2 backend; no app edits by orchestrator; no shell orchestrator; no mutating git)** → **PER-PHASE GATE:** **launch `team/qa` + `team/reviewer` after implementation; verify changes (run tests/evidence honestly; `file:line`; severity; no silent approval; not green if can't verify; no test weakening); **address comments** (revise; re-run QA+reviewer on changes; converge; no silent dismissal)** → **`team/ux`** (phase 4; WCAG 2.2 AA; parallel reviewer; disjoint; measure contrast) → **`team/critic-last`** (after QA+reviewer(+UX); ship/ship-with-follow-ups/block; comments addressed→revise→re-critic). 
**Ordered; can't skip per-phase QA+reviewer+address-comments.** **cap 3–4.** **Can't mark green if can't verify.**

**Handoff envelope** (→): Task ID+goal; context+excerpts/paths; constraints+do-not-touch; acceptance; ownership; deliverable+stop; (scout: q,why,files/terms,docs,budget,map-only). **Report envelope** (←): Status done|waiting|partial|blocked; Pending; Summary; Files changed/evidence `file:line`; Risks; Recommended next. **No `.env*`. No deps w/o user. No push.** See per-phase `subagents`.

## Decision table (≤3 user-owned + T4 scope; **no silent defaults; sign-off before branch**)
- **U1** (phase 3): **CONFIRMED partial:** offset `Pageable`/`Page` + additive metadata + **explicit page controls**. Provisional: **size=10**, `page>=0`, `countQuery`, order kept, reset-on-filter, `placeholderData`, keyset-rejected, **closing-balance server-side vs relabel**, **null-date**, filters, **composite index**. 
- **U2** (phase 2): `(transactionType, sourceId)` key + rest; `UNIQUE` only after dedupe + concurrency; null `sourceId`; supplier; `referenceType`; `@Valid`+advice separate stretch. **NEEDS SIGN-OFF.** 
- **U3** (phase 1): `spring-boot-starter-test`, Vitest+TL+user-event+jsdom, **CI test job**, scaffolding first; else fold tests; no test infra without user. **NEEDS APPROVAL.** 
- **T4 scope** (phase 4): all F1–F14 minimal, must/should/stretch; F6→phase3; F9→contract; paddings; contrast measured. 

## Cross-cutting
No app-code edits by orchestrator; no orchestrator shell; no mutating git; no `.env*`; no self-escalation; `opencode.json`/`.opencode`/`policies` deny; no push; no deps w/o user; docs only; no test weakening; no altering test data/logs/records; run real; openly fix wrong test + say why; not green if can't verify; honest; no invented facts/aria/contrast; provisional≠decided; unknowns flagged. `docs/team`. 

## Estimated LOC per branch (rough; additive; unmeasured; app+tests; excludes locks/generated; planning only)
| Branch | Backend | Frontend | Tests | ~Total |
|---|---|---|---|---|
| `1a-add-backend-tests` | +10 | — | ~250–450 | **~260–460** |
| `1b-add-frontend-tests` | — | +15 | ~200–350 | **~215–365** |
| `2-fix-webhook-upsert` | +10 (+20–60 stretch) | minimal | +80–150 | **~90–230** |
| `3-add-pagination` | +46 (+index; +25–60 balance) | +176–273 | +200–350 | **~350–650** |
| `4-fix-ui-ux-a11y` | +5 (F9) | +258–355 | +80–150 | **~320–580** |
**~1,230–2,280 total.** Step4 cost also manual keyboard/SR/axe/contrast. Per-phase QA+reviewer+address-comments adds effort, not necessarily LOC. **Not measured.**

## Critic resolution (team/critic 1–12; verdict ship-with-follow-ups; re-run per phase + final)
Ownership matrix; hybrid tests; test-infra gate + CI; frozen T1 contract; closing-balance; null date; T2 key/uniqueness/concurrency/null/supplier/referenceType; F9 classification; decision table + sign-off; executable handoff; seed=32; T4 inventory + contrast scheduling. **Residuals:** T4 ordering reconciliation, `page>=0` mechanism, contrast-unmeasured, F9 scope, sign-offs. See `99`.
