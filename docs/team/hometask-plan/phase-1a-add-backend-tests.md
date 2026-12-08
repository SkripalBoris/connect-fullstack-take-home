# Phase 1a — add BACKEND tests to existing code

**Branch:** `1a-add-backend-tests` (off `0-docs`; no `team/`; no push). **Original task:** T3 (backend half). **No feature change.** **Provisional; U3 approval needed.**

## Goal
Backend test infra + **highest-value baseline tests on current behavior** so later phases can't silently regress. **No app-code changes**; **no test weakening**; **don't freeze undecided T1/T4 contracts**; **don't assert known bugs** (e.g. sourceId-only upsert; page-local balance is frontend). 

## Scope / evidence
No backend tests; no `spring-boot-starter-test`; no CI test job. Targets (ranked): **repository JPQL vs H2** (supplier + `type/status` + inclusive `fromDate/toDate` + `fulfilmentDate DESC,id DESC` + tiebreak + **null `fulfilmentDate`**), **`TransactionService`** list mapping + current webhook upsert contract (tighten phase 2/3; **don't bake in the bug**), **controller** contract. 

## Conditional infra (U3; no deps w/o user)
add `spring-boot-starter-test`; `src/test`; `application-test.properties` (**unique test DB; `DB_CLOSE_DELAY`; don't re-`CREATE TABLE` multi-context; `sql.init`**; fixed-date `@Sql` vs `CURRENT_DATE - N`; `@Transactional` vs cleanup). Provisional stacks: JUnit5+Mockito+AssertJ+MockMvc; `@DataJpaTest`/`@WebMvcTest`/`@SpringBootTest`; `@Sql`. **CI backend test job**. 

## Subagent launch strategy (+ per-phase review gate)
- **ONE `team/backend-java`**; no app-code-to-force-green; no second backend; **not green if can't verify**. 
- **PER-PHASE GATE:** after implementation launch **`team/qa` + `team/reviewer`**; verify tests run + would catch regressions (not vacuous); **no test weakening**; address comments; re-run; **not green if can't verify**; **critic-last**. 
- **Envelope both ways.** cap 3–4. 

## Acceptance
baseline green for right reason; checks can fail; no app change; no test-data/log tampering; `mvn test`; **U3 approval**; honest. **LOC ~250–500.** 
## Risks
infra w/o approval; relative seed; multi-context `sql.init`; pre-existing bugs not frozen. 
