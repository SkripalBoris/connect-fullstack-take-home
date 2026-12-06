# Phase 4 — fix UI + UX + accessibility + update tests

**Branch:** `4-fix-ui-ux-a11y` (off `3-add-pagination`; no `team/`; no push). **Original task:** T4. **Provisional; T4-scope sign-off.** WCAG 2.2 AA. 

## Goal
Fix **UX & accessibility** findings + **update tests**; **no regression in 1–3**; contrast **measured**; no invented aria; no app changes to force tests. 

## Baseline
no native interactive; zero `aria-*`/`role`/`<button>`/`tabIndex`/`:focus`/`@media`; no `<form>`; no `index.css`; `lang=en`; `SUPPLIER_ID=1001`. Positives preserved (Escape, status text not icon-only, `Intl`, viewport). 

## F1–F14 (classified; provisional; triaged; not invented; contrast scheduled)
| F | Fix | Class | Triage |
|---|---|---|---|
| F1 keyboard/native | `<button>`,`:focus-visible`, activation keys | presentation | must |
| F2 dialog | `role=dialog`,`aria-modal`,`aria-labelledby`, focus move+trap+restore, Escape, inert bg, id-selection | presentation(+F6) | must |
| F3 states | `aria-busy`,`role=status`/`aria-live`, distinct loading/error+retry/empty, no `??[]`, no silent blank, error boundary, no Invalid Date | presentation | must |
| F4 tabs | `aria-pressed`/tablist+arrows, real `.active` CSS | presentation | must |
| F5 structure | `main`/`h1`/`h2`,`<ul>/<li>`,`<time>`,title/`aria-label` | presentation | must |
| **F6 paging** | **phase-3**: non-page-local balance, `aria-current`, live count, focus preserve, id selection | **contract→3** | must |
| F7 contrast | darker ≥4.5/focus≥3; **schedule measurement (axe); no invented numbers** | presentation | should |
| F8 truncation | show both/`title` | presentation | should |
| **F9 i18n/currency** | `lang`,`<time>`, currency **from data** (not invented); `sourceId` scope; **not fold late** | **contract→3/4** | should |
| F10 color-only | not color-only; keep textual sign | presentation | should |
| F11 emoji | `aria-hidden` | presentation | should |
| **F12 paddings/target** | **paddings** + ≥24×24 hit targets + `@media` reflow + `<noscript>` | presentation | should |
| F13 null-date | no Invalid Date; `string|null`; error≠empty | contract→3 + presentation | should |
| F14 color-scheme | `color-scheme`,`forced-colors`,`prefers-color-scheme`; reduced-motion N/A | presentation | stretch |

**Clusters:** buttons+focus+size+`aria-hidden`; dialog; states; structure+`time`+i18n+contrast; paddings. **F6/F9 serialized; phase-3-first.** 

## Subagent launch strategy (+ per-phase review gate)
- **`team/ux`** audits (WCAG 2.2 AA) + **`team/frontend`** implements (disjoint; no 2 workers same file; no shared backend except frozen DTO); **no app edits by orchestrator**. 
- **PER-PHASE GATE:** after implementation launch **`team/qa` + `team/reviewer`**; verify keyboard/SR-readiness/axe/contrast/no regression; **address comments**; re-run; not green if can't verify; no test weakening. 
- **`team/ux`** review **parallel reviewer**; **critic-last**. **NOT snapshot-only; manual keyboard + SR + axe + contrast + zoom/reflow + forced-colors.** **Envelope both ways.** cap 3–4. 

## Acceptance
semantic HTML; keyboard; dialog/focus; states/`aria-live`; structure; paddings/24px; contrast measured; no color-only; `<time>`; no invented aria; tests green for right reason; no regression. 

## LOC ~320–580. 
## Risks
F6/F9 ordering; unmeasured contrast; SPA/no-JS; paging interplay. 

## Future (see 99)
slim list + on-demand detail; server-side balance; `index.css`; i18n; reduced-motion; `color-scheme`. 
