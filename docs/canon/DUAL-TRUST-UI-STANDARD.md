<!-- [2026-12-05 05:57 PM Johnny Chu - Chu Hoàng Anh] CANON-DTUI — chủ giao 2026-12-05: chuẩn giao diện Dual Trust cho OpenSilk View Framework, nguyên văn + §12 kiểm kê P0. -->
# Dual Trust UI Standard — OpenSilk View Framework

> **Bản chuẩn trên `main` của bizcity-platform** (R-FLOW-7: artifact, chat, nhánh chưa merge là bản làm việc). Thân tài liệu giữ **nguyên văn** bản chủ giao ngày 2026-12-05; mọi API, lệnh, đường dẫn, schema, ngưỡng trong đó là **đề xuất**, chưa phải mã đã có. Phần bổ sung của nền tảng nằm ở mục cuối (bản đồ sang cơ chế đang có, khoảng trống, việc từng repo).

- Status: proposed for review; not an implemented capability or certification
- Owner proposed: Bizcity Platform Orchestrator (canon), OpenSilk (view/technical contracts), Open-Kế toán (financial semantics/evidence)
- Scope: Vietnam-first business applications; first reference app: Personal Asset Management Skill
- Governing principles: Lean Dual Trust, Small Core. Unlimited Business., Zero Core Duplication, Minimal Kernel, Business as Extension, API/MCP First, Pay for What You Use, Stable Contracts, Trust Without Bloat.
- Related: Lean Dual Trust Canon, Failure Ledger Canon, Agent Adoption Scoreboard, Financial Trust Scoreboard. Locate canonical paths in current repos before editing; do not duplicate them.

## 1. Problem and product goal

The supplied screenshot shows a running local development demo at 127.0.0.1:8141, PostgreSQL, workspace demo, explicitly not production, with navigation Tổng quan / Tài sản / Bảo hiểm. The overview shows 9 assets, total purchase price 131,120,000 VND, and a phone warranty expiring 20/12/2026. Footer reports OpenSilk 0.8.0-beta.1. This proves only what is visible in the screenshot; it does not establish backend conformance, an accounting integration, financial accuracy or production readiness.

The UI must help a nontechnical user understand where figures came from, what checks actually ran, which limitations remain, and how to inspect evidence. Claude/Codex must generate this experience automatically using the existing View Framework and UAR, not reinvent it in each app. Dual Trust is a USP, never a fabricated badge.

## 2. Canonical requirements

| ID | Requirement |
|---|---|
| DTUI-01 | OpenSilk owns reusable presentation primitives and technical trust semantics. Open-Kế toán owns accounting semantics and evidence. App owns industry workflows and configuration. |
| DTUI-02 | Every generated business app MUST expose a compact Trust entry point; show only checks relevant to enabled capabilities. No persistent giant trust banner. |
| DTUI-03 | Never derive a passed trust status from branding, package installation, static mock data, or a successful HTTP response alone. |
| DTUI-04 | Every official material financial figure MUST have source, scope, timestamp, calculation/policy and accessible evidence, or be explicitly marked unavailable/unverified. |
| DTUI-05 | Distinguish purchase cost, carrying amount, estimated market value, insurance coverage, cash flow and official ledger amounts. Never substitute one for another. |
| DTUI-06 | For accounting applicability, distinguish not_applicable, applicable_not_connected and connected; distinguish reference-spec-only from live accounting results. No forced accounting runtime for non-accounting use cases. |
| DTUI-07 | Read-only trust UI must never grant permission; authorization remains server-side. Sensitive evidence must be scoped by authenticated user/workspace/book and redacted when appropriate. |
| DTUI-08 | For material writes, present a plan/preview of data, business and accounting impact; enforce approval, conformance and idempotency at backend, not UI. |
| DTUI-09 | Use shared view components and contracts; no copied trust UI in generated repositories. Existing APIs/MCP/registry/CI should be reused. |
| DTUI-10 | Demo, mockup, sandbox, production and evidence freshness must be distinguishable. A mockup is not proof. |
| DTUI-11 | Missing evidence, stale evidence, failure, permission denial, offline, and unknown states must be visible and actionable, not silently converted into green. |
| DTUI-12 | Critical gates are independent; no averaged trust percentage can mask a failed financial/security invariant. |
| DTUI-13 | The same evidence reference and semantics must be available to permitted agents via existing API/MCP tools. Agent must not invent evidence or recalculate an official amount as authoritative. |
| DTUI-14 | A failed verified check may link to an existing Failure Ledger case and approved repair guidance; no raw logs/PII/secrets in public UI, no automatic unauthorized repair. |

## 3. UI architecture and placement

Use progressive disclosure. Keep everyday work central. Three visibility levels:

1. App shell: app name, environment label (Demo/Production), compact Dual Trust control with accessible status of both layers and a link to Trust Center. No forced Open-Kế toán logo or green check if not active.
2. Business view: evidence-enabled financial KPIs, source/status indicator, exceptions and relevant workflow step/status; user can click a figure to inspect its origin.
3. Trust Center/drawer: detailed checks, applicability, last verified time, release/contract/policy versions, evidence, exceptions, next actions. Separate technical internals for developer/admin roles.

Navigation proposal for reference app: Tổng quan, Tài sản, Bảo hiểm, Lịch sử (if history capability exists), Trung tâm tin cậy. Do not invent functionality to fill screens. If unavailable, show an explicit empty state or defer the menu item.

Style: restrained, clear Vietnamese terminology, white/neutral surface, dark readable text, consistent spacing, one main accent; reserve green for verified success and amber/red for actionable statuses. No badges purely for decoration. Use text + icon, never color alone. Avoid excessive dashboards, huge logos or decorative scores. Responsive desktop/mobile; keyboard, focus, contrast, readable typography and screen-reader labels.

## 4. Reference screen — Personal Asset dashboard

Reuse screenshot figures strictly as demo data. Do not infer asset categories, market value, completeness of purchase documents or ledger state.

- Header: Tài sản cá nhân | Dữ liệu demo | Tin cậy: Chưa đủ bằng chứng (until verified) | Chi tiết.
- Trust details: Kỹ thuật (OpenSilk): Chưa kiểm chứng; Nghiệp vụ (Open-Kế toán): Chưa xác định phạm vi. If audit later proves checks, use actual reported results only.
- KPI 1: Số tài sản — 9; source status and link to asset list/evidence. Do not state all are verified.
- KPI 2: Tổng giá mua — 131.120.000 đ; label 'Giá mua đã nhập, không phải giá trị hiện tại'; evidence link; do not assert ledger or verified amount unless backed.
- Business alerts: warranty expiring 20/12/2026 — Điện thoại (demo); distinguish temporal reminder from technical failure.
- Next actions: add/review asset and attach supporting documents if supported. No fabricated counts, charts, asset values or policy confirmations.

For personal asset tracking without formal bookkeeping, financial trust may be limited to business spec, source validation and calculation; declare that no ledger is connected/needed. If accounting is required by configured scope, missing ledger connection is an unmet condition, not not_applicable. Support future enterprise fixed asset use only after domain policy and tests exist.

## 5. Evidence drawer and Trust Center

Evidence drawer: title/metric, value + unit, result type, scope/workspace/book, data-as-of, calculation description or formula, source records with permission-aware drill-down, policy/contract/version when applicable, evidence ID, verification status, exceptions, last verification, and safe next action. If no evidence available, explicitly explain what is missing; no fictitious receipt ID. For total purchase price, aggregation must be defined by asset spec (inclusion/exclusion, currency and rounding) and tested; show the actual implementation only after inspection.

Trust Center: two compact sections:

- Technical Trust: environment, release, checks for authorization, schema/migration, integrity, compatibility, backup/restore and relevant security controls **only when evidence exists**. Distinguish release CI, setup health checks and runtime checks. A passing release test does not certify production data.
- Business Trust: scope/applicability, relevant spec/policy version, source document checks, business rule conformance, reconciliation and ledger trace if active. No formal accounting claim without accounting evidence.
- Show check inventory (passed/failed/pending/stale/not applicable/not authorized), scope and last verified time. Missing check must not be removed just to improve a percentage. Never present '100% secure' or '100% accurate'.
- User actions: review evidence, run allowed read-only checks, resolve issue, or request approval. Admin-only diagnostics and Failure Ledger links are scoped and redacted.

## 6. Framework primitives — logical contracts, not mandatory new packages

Audit current UAR/View Framework and use its primitives first. Proposed names are illustrative:

| Primitive | Responsibility |
|---|---|
| AppTrustEntry | Compact entry point in common shell, environment-aware |
| TrustStatus | Render typed scope-aware state without invented claims |
| TrustCenter / TrustDrawer | Progressive disclosure and evidence/check navigation |
| EvidenceMetric | KPI with semantic label, provenance/status and evidence action |
| EvidenceDrawer | Source, calculation, snapshot, policy and trace links |
| BusinessFlowStatus | Document/workflow state and ledger impact if applicable |
| ActionPreview | Preview impact, approval requirement and confirmation |
| TrustException | Missing evidence/failure/stale data, owner/action |
| SetupReceipt | Enabled modules, config scope, checks and unmet prerequisites |

Prefer composition via existing view registry/DSL/manifests. No new frontend framework, separate trust runtime, mandatory MCP server, new data store or dozens of packages. Load detailed checks lazily. App declares capabilities and metric bindings; it cannot override hard-gate semantics. A shared layout must not fetch all trust evidence synchronously. Keep business names/text configurable.

### Illustrative machine-readable view declaration (not existing syntax)

```yaml
app: personal-asset-management
trust:
  entry: compact
  technical:
    provider: existing-opensilk-trust-provider
  business:
    spec_ref: resolve-existing-versioned-asset-spec
    accounting_applicability: undetermined
    provider: resolve-business-evidence-provider
views:
  overview:
    metrics:
      - id: asset_count
        label: Số tài sản
        source: resolve-existing-asset-count-query
        evidence: required_for_verified_claim
      - id: purchase_total
        label: Tổng giá mua
        semantic_type: purchase_cost_total
        currency: VND
        source: resolve-existing-purchase-total-query
        evidence: required_for_verified_claim
```

These are symbolic placeholders, not code to paste without resolving real contracts. Do not put UI hard-coded evidence in business config.

## 7. Trust/Evidence contract requirements

Reuse existing Trust Engine, capability, policy, financial evidence, and MCP contracts; add only missing fields after gap analysis. Separate status dimension from accounting applicability and connection. Example conceptual fields: scope (app/workspace/tenant/book/release), check_id, layer, subject, applicable, outcome, observed_at, expires_at or freshness policy, evidence_ref, verifier/version, reason_code, next_action, access_scope. Evidence includes metric semantics, value as decimal string when monetary, currency/unit, source refs, data-as-of, calculation/policy version, result status (recorded/unreconciled/estimated/posted/etc.), verification state and provenance.

States: verified, failed, not_verified, stale, not_applicable, unavailable, not_authorized. Define aggregation from required applicable checks; failed critical gate must remain visible, missing required check cannot pass. UI status describes exact scope and freshness; CI receipt cannot stand in for data verification. Unknown applicability remains unknown. Evidence access must be authorized. Do not disclose raw tokens, sensitive logs or cross-tenant data. Do not let an LLM produce authoritative figures or evidence receipts.

For writes, use existing API/MCP authorization + business conformance + accounting kernel where applicable. Preview must not commit. Server revalidates at commit, including changed state/expired approval, with correct idempotency. If finance applies, only Accounting Kernel posts; UI/agent never patches ledger directly. For personal non-ledger mode show data change preview without fake debit/credit lines.

## 8. Claude Code deliverables — mockup shots and real shots

Produce two distinct groups: proposed mockup shots (clearly labeled design/fixture) and actual runtime screenshots (real app + real evidence state). Prefer existing screenshot tooling, browser automation or Playwright already available. Do not introduce a screenshot dependency into the production app. If runtime capture is unavailable, record blocker and do not label mockups as runtime evidence.

| Shot | Required contents | Acceptance |
|---|---|---|
| 01-overview-desktop | Clean dashboard; demo label; compact Dual Trust entry; 9 and 131.120.000 đ; warranty alert | No invented verification, correct semantic label |
| 02-evidence-drawer | Click purchase total; scope, sources, calculation, freshness, status | Visible source drill-down if permitted; honest unavailable state otherwise |
| 03-trust-center | Two layers with check status and applicability; last verification and next action | Technical vs financial evidence distinguishable; no marketing-only badge |
| 04-asset-detail | Actual asset record; source document/history and data status where supported | No fabricated receipt or ledger reference; scoped evidence |
| 05-action-preview | Add/update/transfer or dispose asset only if supported; show actual impact and approval | Preview does not commit; unsupported features clearly marked as design only |
| 06-exception-state | Missing source, failed check or stale/unavailable evidence in fixture/sandbox | Never green; meaningful recovery guidance; no leaked sensitive data |
| 07-setup-receipt | Enabled capability, versions, setup checks, limitations and go-live readiness | Demo vs production, pending gates and accounting applicability clear |
| 08-mobile | Overview + evidence drawer/trust entry responsive | No horizontal overflow; readable, usable keyboard/touch |
| 09-accounting-connected | Controlled fixture or real test integration with ledger evidence | Clearly labeled; same view primitives, posted result from accounting provider only |
| 10-cross-app-reuse | Second small industry app or existing app using same primitives | No copy-paste of trust widgets or duplicated financial logic |

Suggested screenshot sizes: desktop 1440×900, mobile 390×844 CSS pixels; optional narrower viewport if supported. Save under existing docs/screenshots convention or proposed `docs/ui/dual-trust/{mockups,runtime}/`. Attach screenshot manifest with kind, route, viewport, commit, environment, fixture/evidence state, timestamp and test reference. No real personal financial data in public screenshots. A mockup approval is not release approval.

## 9. Acceptance tests and scoreboard

Baseline first; unknown remains unknown. Keep this as extension/mapping to existing scoreboard IDs, not a competing scoreboard. Targets below are proposed for the reference app release, not observed results.

| Metric | Formula / evidence | Target |
|---|---|---|
| Trust Entry Coverage | applicable generated apps with shared entry / eligible apps | 100% in test set |
| False Verified State | verified UI claims with missing/failed/stale/wrong-scope evidence | 0 in test suite |
| Material Metric Evidence Coverage | material official metrics with authorized resolvable receipts / eligible official metrics | 100% critical tested metrics |
| Numeric Consistency | UI/API/MCP same-snapshot amount equal under same policy / compared metrics | 100% critical test cases |
| Evidence Drill-down Success | permitted completed evidence drill-downs / attempted permitted drill-downs | >=95% initially; critical fixture 100% |
| Cross-tenant Evidence Leakage | forbidden evidence disclosed in adversarial tests | 0 |
| Failed Critical Gate Visibility | critical failures visibly surfaced / simulated critical failures | 100% |
| Applicability Accuracy | correctly labeled accounting scenarios / tested scenarios | 100% critical cases |
| Unauthorized Commit / Preview Mutation | unauthorized committed actions or preview side effects | 0 in test suite |
| Core Duplication | copied trust component implementations / architecture review | 0 |
| Shared View Reuse | eligible reference apps using shared primitives / tested apps | 100% for 2 initial apps |
| Time to Evidence | p50/p95 from user click to usable drawer; record timeout/error separately | baseline then propose budget |
| Page Load Overhead | p50/p95 and request count vs same app without trust UI | baseline; agree budget, block unexplained regression |
| UI Context/Token Cost | tokens per successful generated app using shared view vs baseline | measure matched tasks, aim reduction |
| Trust Comprehension | representative users correctly distinguish demo, evidence status, purchase value, accounting applicability | >=90% in pilot; report sample size |
| Setup Time | clean environment to usable app and separately to verified setup | preserve platform Quick Win budgets when comparable |

Required scenarios: verified technical/unverified business; personal non-ledger applicable decision; accounting needed but disconnected; both verified with scoped fixture; stale/revoked receipt; failed check; evidence permission denied; network loss; different currency/scope; critical check missing; no proof of backup; preview/commit race; mobile and keyboard; two apps reuse same components. Test UI and server contracts; browser screenshots alone are not sufficient. Record receipts by release, report denominator/sample count and failures. Feed reproducible failures to Failure Ledger, link regression assets and measure reuse; do not add unrelated checks to the core just to fix one app.

## 10. Repository routing and implementation phases

- bizcity-platform: canonical requirement, orchestrator routing, acceptance checklist, scoreboard mapping, cross-repo evidence and Failure Ledger coordination.
- open-silk: shared view shell/primitives, provider contract, technical trust rendering, UAR generation and shared tests; no financial semantics reimplementation.
- open-ketoan: accounting applicability/policy semantics, deterministic financial evidence and domain conformance; reuse OpenSilk infrastructure; no new mandatory ERP screens.
- Personal asset Skill/reference repo: spec, metric definitions, workflow, minimal config and tests; no copied trust components; no formal ledger claim without provider.
- clone-everything/other Skills: discover and reuse approved template/contract; generated repository declares bindings; no new implementation of UI infrastructure.

P0 audit: locate existing View Framework, manifests, UAR PHASE-004/005 if present, Trust Engine, evidence, SelfCheck and existing UI primitives. Produce AS-IS / reuse / gap / owner table. Confirm actual asset semantics, status and accounting scope. Capture current runtime baseline if possible.

P1 design: produce mockup shots 01–08, state matrix and component mapping. Build one compact Trust entry and evidence metric/drawer with honest unverified state. Review visual hierarchy before widening scope.

P2 implementation: wire real providers, Trust Center, safe action preview only for supported workflows, setup receipt; run acceptance tests and capture runtime shots. Compare metrics to baseline.

P3 reuse: prove second app can declare the same shared components without copy-paste; test accounting-connected mode in controlled environment; update Skill, AGENTS.md / developer docs and machine-readable manifests in canonical locations. Record lessons in Failure Ledger. Avoid creating new packages or core services unless admission review demonstrates necessity.

Definition of Done: shared primitives render via actual framework, honest status from actual providers, two apps demonstrate reuse, critical tests pass, screenshot sets separated, accessibility and mobile tested, no bypass of business/security gates, benchmark receipts and limitations documented. If provider unavailable, show unavailable/unverified and record gap; do not claim full Dual Trust readiness.

## 11. Copy-ready task for Claude Code / VS Code

Read this requirement and existing canonical docs before editing. Audit source and identify exact files/components/contracts already available. Do not create a new UI framework or duplicate Trust Engine/Accounting Kernel. Start with the supplied personal asset demo and reproduce the baseline. Design 8 mockup shots plus accounting-connected and cross-app-reuse variants; mark mockups clearly. Show a small common Trust entry, evidence-aware KPIs, evidence drawer, Trust Center, honest exception states, setup receipt and safe action preview. Use the observed 9 assets and 131.120.000 đ only as demo reference; do not invent provenance or accounting status. Build reusable primitives within existing OpenSilk View Framework/UAR and adapt this Skill through declarations only where feasible. Route accounting semantics to Open-Kế toán; explicitly resolve accounting applicability. Verify frontend and backend authorization, numerical consistency, freshness and failure behavior. Capture real runtime screenshots separately. Produce an implementation report with AS-IS, reuse, gap, repository owners, file paths, test evidence, screenshots, measured baseline/after, unresolved blockers and next smallest increment. Update existing docs and scoreboard, link failures and regression assets to Failure Ledger. No green badge based on self-declaration. No deploy/production claim without required approval and evidence. Keep Small Core. Unlimited Business.


---

## 12. Kiểm kê P0 (bổ sung của bizcity-platform, 2026-12-05)

<!-- [2026-12-05 05:57 PM Johnny Chu - Chu Hoàng Anh] CANON-DTUI — kết quả P0 Reuse Audit (chỉ đọc mã) open-silk 6fbe219 + open-ketoan apps/web; chủ quản; bước kế tiếp. -->

§1–§11 ở trên là **nguyên văn** bản chủ giao ngày 2026-12-05. Phần này là kết quả P0 audit, làm bằng cách đọc mã, không chạy gì: open-silk tại commit `6fbe219` (web-shell 0.8.0-beta.2) và open-ketoan `apps/web`.

**App tham chiếu:** "Tài sản cá nhân" trong ảnh chụp là `examples/personal-assets/` của open-silk (cổng 8141, mockup 8140). Menu "Tổng quan" viết cứng trong `web/pa.mjs`; "Tài sản" từ `module.mjs`; "Bảo hiểm" là module drop-in `modules/insurance/`; thẻ dashboard ở `cards.mjs`.

| Nguyên mẫu (§6) | open-silk | open-ketoan `apps/web` | Hướng |
|---|---|---|---|
| App shell, menu | **thiếu** trong web-shell; menu đã sinh từ `core.meta.menu` (`defineScreen({menu})`) | có: `AppLayout`, `SideNav`, `ModuleBar`, `PinBar`, menu từ danh sách module | đưa **mẫu** vào web-shell; không chép mã |
| Profile Personal / Business / Enterprise | thiếu (`runner.profile` của UAR là hồ sơ chạy, không phải hồ sơ người dùng) | thiếu | khái niệm mới, chốt bằng thiết kế |
| AppTrustEntry / TrustStatus | thiếu. Nguồn thật đã có: `/health/ready`, `core.module.list`, `DiagOutcome`, trust-scoreboard | nhãn môi trường từ `/api/v1/system/health`; trạng thái tuân thủ ghi bằng chữ, không % (HT06) | kiểu `TrustStatus` bảy trạng thái (§7) |
| TrustCenter / Drawer | ui-kit `Sheet`, slot `shell:header:trailing` | Drawer chưa xuất qua ui-kit; DEV01/02/04/07 | dựng trên `Sheet` |
| EvidenceMetric / EvidenceDrawer | thẻ dashboard **không** có nguồn; biên nhận ghi `{evidenceId, hash, at}`; `GET /api/v1/evidence/:id` mới được nhắc trong mã | `WhyPanel`, `MaTraCuu`, `dev/ui.tsx` | gắn nguồn vào thẻ; drawer đọc biên nhận |
| ActionPreview | backend `?dryRun=1` (opt-in từng action), `planRepair` | `PostingGate` (kế toán, giữ ở open-ketoan) | preview chạy trên dry-run, không commit |
| SetupReceipt | dữ liệu có: `approval.json`, `modules.lock.json`, `bizcity.template.lock.json` | thiếu | chỉ đọc các tệp này |
| Command palette, tab làm việc | thiếu | `MenuSearch` (Ctrl+K, chỉ điều hướng), `TabWorkspace` | chỉ bật ở profile Business / Enterprise |
| Setup wizard, lịch, agent panel | thiếu | thiếu wizard chung / lịch; trợ lý là bot hỏi đáp theo luật | sau P3 |

**Chủ quản (§10):** nguyên mẫu dùng chung ở open-silk `packages/web-shell`; ngữ nghĩa kế toán (applicability, PostingGate, bằng chứng sổ) ở open-ketoan; app personal-assets chỉ khai báo. **Bước kế tiếp:** mockup 01–08 có nhãn MOCKUP để chủ duyệt, rồi PR thiết kế trong open-silk trước PR mã (đụng thư viện dùng chung).
