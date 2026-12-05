---
title: Bizcity Agent-Centric Platform Strategy & OpenSilk Agent Adoption Roadmap
version: 0.1.0
status: strategic-direction-confirmed; implementation-proposal
as_of: 2026-12-05
audience: [Bizcity leadership, architecture lead, domain experts, Claude Code, Codex, VS Code agents, Setup Academy]
scoreboard: docs/standard/metrics/opensilk-agent-adoption.json  # bizcity_adoption_scoreboard@1 (bản gốc đặt tên .yaml — xem §12.2)
---

<!-- [2026-12-05 02:58 PM Johnny Chu - Chu Hoàng Anh] STRATEGY-AGENT-CENTRIC — chủ giao 2026-12-05: "bổ sung vào tài liệu, lộ trình, tầm nhìn và update các chỉ số … để bảo đảm chỉ số được public, SEO, được cộng đồng biết đến". -->
> **Bản chuẩn trên `main` của bizcity-platform** (R-FLOW-7: artifact, chat, nhánh chưa merge là bản làm việc). Thân tài liệu §0–§11 giữ **nguyên văn** bản chủ giao ngày 2026-12-05; mọi API, lệnh, đường dẫn, ngưỡng trong đó là **đề xuất**, chưa phải mã đã có. Phần bổ sung của nền tảng nằm ở **§12** (bản đồ triển khai theo repo, trạng thái bằng chứng). Danh mục chỉ số máy đọc: [`docs/standard/metrics/opensilk-agent-adoption.json`](../standard/metrics/opensilk-agent-adoption.json), quy tắc đo: [BIZCITY-ADOPTION-SCOREBOARD-v1](../standard/BIZCITY-ADOPTION-SCOREBOARD-v1.md).

# Bizcity Agent-Centric Platform Strategy

## 0. Mandate — yêu cầu đọc trước khi triển khai

Tài liệu này chuyển định hướng đã chốt ngày 05/12/2026 thành chiến lược cấp Bizcity Platform và chương trình phát triển dài hạn cho OpenSilk. Dùng làm đầu vào cập nhật CANON/strategy, roadmap, ADR, contracts, documentation, test plans và backlog đang tồn tại. Không coi tài liệu này là mô tả source code đã triển khai. Các tên API, lệnh, vị trí thư mục và ngưỡng dưới đây là đề xuất; audit repo và xác nhận owner trước khi thay đổi. Tận dụng PHASE-004/005, Universal App Runner (UAR), Trust Engine, Clone Everything, Open-Setup; không sinh thêm nhiều package, service, repo nếu chưa có lý do đo được. Không tự sửa nguyên tắc kế toán, quyền truy cập, chính sách pháp lý hoặc dữ liệu sản xuất.

**Vision:** The default foundation for AI-built business applications.

**Mission:** Dân chủ hóa quyền làm chủ công nghệ, dữ liệu và nghiệp vụ. Để con người và AI xây, sử dụng, thay thế và nâng cấp ứng dụng độc lập như một hệ thống xuyên suốt, tin cậy, tự chủ.

**Core thesis:** Agent là trung tâm điều phối; Context là tài sản; phần mềm là công cụ; con người là chủ thể có thẩm quyền xác lập mục tiêu, chính sách và các bất biến quan trọng.

**North Star:** Thời gian và chi phí để biến một ý định nghiệp vụ thành kết quả đúng, an toàn, có thể kiểm chứng và duy trì được — không phải số dòng code sinh ra. OpenSilk phải được lựa chọn vì hiệu quả được chứng minh, không phải vì ép agent luôn dùng framework.

### 0.1. Các nguyên tắc không đánh đổi

1. Core as Dependency / Zero Core Duplication: không nhân bản core vào repo ứng dụng; dependency có version, lock, public API và compatibility. Có thể thay core theo contract, không ép app kết nối runtime trung tâm.
2. Business as Code: versioned Specs, Rules, Workflows, Tests, Skills, Contracts và evidence; nghiệp vụ có owner và phạm vi áp dụng.
3. Independent Apps: mỗi ứng dụng có lifecycle, deployment, quyền và dữ liệu thuộc trách nhiệm riêng; liên thông không đồng nghĩa shared DB.
4. Data & Context Continuity: identity, provenance, trạng thái, lịch sử chứng từ, event, quyền và số liệu không bị đứt khi thay app, core, agent hoặc hạ tầng.
5. Trust by Design: không qua mandatory gates thì không release/deploy; AI không tự phê duyệt chính sách nghiệp vụ hoặc quyền vượt thẩm quyền.
6. Self-Evolving Foundation: mỗi lỗi đã xác minh phải được triage và trở thành tài sản dùng lại hoặc có lý do loại trừ rõ ràng.
7. Deploy Anywhere & Sovereignty: người dùng sở hữu dữ liệu, code, quyền export và lựa chọn hạ tầng; không bắt buộc gửi dữ liệu về registry/cloud.
8. Lean by Default: giải quyết bằng cấu hình, contract, dependency và test trước khi tạo service/package mới. Chỉ tách khi có boundary hoặc nhu cầu vận hành được chứng minh.

## 1. Kiến trúc Agent-Centric: một trợ lý, nhiều công cụ, một mạch ngữ cảnh

Tầm nhìn dài hạn: mỗi người có thể có trợ lý kiểu Dot, Cowork, Muse hoặc bất kỳ agent tương thích nào. Hàng trăm công cụ phần mềm xung quanh agent phục vụ công việc, kinh doanh và đời sống; mỗi công cụ giải một bài toán tốt, không cố biến mọi nghiệp vụ thành một ứng dụng monolith. Tên các trợ lý chỉ minh họa mô hình, không khẳng định tích hợp sẵn với các sản phẩm đó.

```mermaid
flowchart TD
 H[Human: intent, consent, policy, approval] --> A[Personal / enterprise agent: plan and orchestrate]
 A <--> C[Context layer: authorized references, state, provenance]
 A <--> T[Tool discovery and execution: MCP / API / Skills]
 T --> P[Independent business and personal applications]
 P --> K[OpenSilk UAR + versioned core dependency]
 K --> G[Trust Engine: rules, conformance, security, migration]
 P <--> E[Contracts: identity, documents, events, permissions]
 P --> D[Owned data and deployment]
 R[Business Registry: specs, tools, tests, evidence] --> T
 G --> F[Reviewed learning assets]
 F --> R
```

### 1.1. Context là tài sản, không phải một đoạn prompt

Context phải có khả năng export, reference, truy xuất đúng quyền, cập nhật, audit, dùng lại và phục hồi. Không thiết kế “context liền mạch” bằng cách dồn toàn bộ dữ liệu cá nhân/doanh nghiệp vào prompt hay vector database chung. Phân biệt context operational (nguồn sự thật trong app), context reference (chỉ tham chiếu tới nguồn sự thật), context derived (summary/embedding có provenance, có thể tái tạo), context personal/private (không đồng bộ ra ngoài mặc định).

Đề xuất minimum Context Envelope dùng lại từ contract hiện có, không tạo schema song song nếu đã có:

```yaml
schema_version: 1
context_ref: ctx:example:task-001
subject_ref: entity:customer:opaque-id
tenant_ref: tenant:opaque-id
book_ref: book:opaque-id  # nếu nghiệp vụ có book; tenant không mặc định là pháp nhân
actor_ref: actor:opaque-id
purpose: fulfill-order
source_ref: app:open-kiot/order:opaque-id
source_version: '1'
observed_at: '2026-12-05T07:00:00Z'
correlation_id: opaque-id
classification: confidential
policy_ref: policy:order:1
consent_ref: consent:opaque-id  # khi cần
freshness: {max_age_seconds: 300}
```

Server xác minh actor/tenant/scope từ identity và policy; dữ liệu do agent gửi không tự cấp quyền. Tool nhận reference + yêu cầu tối thiểu, resolve context theo quyền, trả outcome + receipt + evidence reference. Snapshot/version dùng để phát hiện stale context; state-changing tool phải có concurrency và idempotency phù hợp. Khi quyền bị thu hồi, app/agent phải ngừng truy cập và vô hiệu cache phù hợp. Hạn chế PII trong traces; tenant isolation, retention, export/delete theo policy và quy định áp dụng.

### 1.2. Tool contract và trust boundary

MCP là một mặt phẳng truy cập công cụ, không thay thế domain contract, policy hoặc transaction. Dùng chung tool metadata: stable tool ID, version, description, input/output schema, scope, tenant/book applicability, side_effect_class, idempotency, freshness, preconditions, expected errors, result receipt, examples, supported core versions. MCP adapter và REST/API dùng cùng domain service, không triển khai nghiệp vụ hai lần. CLI cho thao tác local; MCP/registry cho discovery, capability và truy cập được cấp quyền. Agent/adapter không truy cập DB trực tiếp để bỏ qua kernel.

Phân lớp side effect: read-only, draft, reversible write, irreversible/financial/privileged. Rule engine quyết định việc nào được tự động, việc nào cần approval, giới hạn số tiền/phạm vi và ai phê duyệt; approval gắn actor, payload hash, purpose, expiry, scope. Không biến zero friction thành zero consent. Agent chỉ được thao tác qua capability đã cấp; chặn tool injection, untrusted registry content, credential leakage, replay, confused deputy và cross-tenant access. Không tự chạy script từ asset chưa xác minh.

Ví dụ POS bán hàng → Inventory xác nhận movement → Open-Kế toán nhận accounting_event qua contract → Conformance Gate → Accounting Kernel duy nhất ghi ledger → domain event sau commit → agent nhận receipt và reconciliation status. Agent không tự tạo bút toán ngoài kernel; người có thẩm quyền phê duyệt rule, chart of accounts, kỳ, chính sách giá vốn và exception. Inventory Engine không trực tiếp ghi sổ cái. Event replay phải idempotent; outbox/inbox và compensating workflow phù hợp boundary; không giả định distributed ACID.

### 1.3. Trách nhiệm các thành phần

| Thành phần | Trách nhiệm | Không làm |
|---|---|---|
| Bizcity Platform | CANON, standards, governance, strategy, metrics | Không ép monolith |
| OpenSilk Core + UAR | Runtime, contracts, dependency, app lifecycle, golden path | Không ôm mọi business logic |
| Clone Everything | Entry point, skill orchestration, spec-to-app workflow | Không sao chép core, không tự phê duyệt rule |
| Business Registry | Discovery, asset metadata, version, compatibility, evidence | Không lưu mặc định data riêng/credential |
| Trust Engine | Conformance, SelfCheck, SelfFix, DB Doctor, safe migration, audit | Không auto-fix nghiệp vụ mơ hồ/phá dữ liệu |
| Open-Setup | Deploy, preflight, health, backup, restore, rollback/recovery | Không vượt trust gate |
| Open-Kiot, Open-Kế toán, Open-Cake, app ngành | Reference apps và domain authority theo phạm vi | Không chia sẻ DB để bỏ qua contract |
| Setup Academy | Business mastery, AI mastery, context/tool orchestration, expert network | Không đào tạo chỉ biết prompt hoặc code |

## 2. Zero Friction Strategy — tám cấp độ, theo đuổi lâu dài

Zero là hướng tối ưu ma sát có thể loại bỏ, không phải hứa mọi thao tác miễn phí, tức thời hay không cần phê duyệt. Mỗi cấp có owner, test, metric, evidence, quick win (D0–D30), small win (D31–D90) và scale (D91–D365). Cần đo cold-start và warm-start riêng; không được bỏ lỗi hoặc thời gian setup khỏi báo cáo.

| Cấp | Friction cần loại | Quick win D30 | Small win D90 | Scale D180–365 | KPI chính |
|---|---|---|---|---|---|
| ZF1 Discovery | Agent không biết dùng gì, asset không tìm được | Manifest, quickstart, search query eval 30+ | Registry search, SEO landing, Recall@5 ≥80% | Federated index, multi-locale, relevance & holdout | ZF01, AD01–12 |
| ZF2 Learning | Đọc quá nhiều docs, gọi sai API | Versioned golden path và example có test | Progressive disclosure, error docs, skill eval | Doc drift gate, generated API reference, agent usability eval | ZF02, AD08–10 |
| ZF3 Setup | Cài thủ công, dependency conflict | UAR clean bootstrap, dry-run, non-interactive | Sample app p50 ≤2 phút, success ≥95% | OS/architecture profiles, lock reproducible, cache | ZF03–04 |
| ZF4 Configuration | Agent phải quyết lại stack, secrets, ports | Safe defaults, config schema, preflight | ≤1 sửa config kỹ thuật median, profile deploy | Policy-driven profiles, secrets isolation, automated diagnostics | ZF05, PE08 |
| ZF5 Business | Tự viết lại nghiệp vụ, thiếu test | 3 domain packs, 10 verified assets | MVP tier nhỏ ≤10 phút, reuse ≥40% | Marketplace/federation, localization, expert-led catalog | ZF06, PE01–07, BR01–06 |
| ZF6 Integration | Mapping tùy tiện, data đứt gãy | 2 app dùng shared contract, trace ID | Cross-app replay, identity, reconciliation test | Portable adapters, context envelope, capability discovery | ZF07, TR03–04, TR08, AP03 |
| ZF7 Deployment | Setup hạ tầng dài, thiếu restore | Open-Setup staging profile, health + backup | Verified staging p50 ≤10 phút, success ≥95% | Multiple deployment profiles, restore drills, SLO | ZF08, OP01–06 |
| ZF8 Upgrade | Nâng core phá plugin/DB | Compatibility matrix, upgrade plan, snapshot | Rehearsal ≥95%, no critical regression | Automated safe upgrade cohorts, expansion/contraction, recovery | ZF09, TR05–06, OP06 |

### 2.1. Golden path: một ý định → ứng dụng kiểm chứng

1. Agent phân loại intent, scope, permission, rủi ro; nếu project đang có stack khác, không đổi framework tùy tiện.
2. Tìm asset/skill bằng capability, domain, locale, version, license, trust level; chọn có lý do. Nếu không phù hợp, từ chối dùng hoặc giải thích phương án thay thế.
3. Kiểm tra prerequisites + supported core versions; lập plan, dry-run với side effects; xin phê duyệt khi cần.
4. Init UAR, pin dependencies, provision local dev theo profile, tạo app manifest + business spec + lock; không copy core.
5. Reuse asset verified, bổ sung phần nghiệp vụ riêng; chạy acceptance + invariants; phân biệt demo và production readiness.
6. SelfCheck/DB Doctor, security/contract tests; chỉ SelfFix safe, có review/dry-run/idempotency và evidence.
7. Deploy bằng Open-Setup khi được phép; health, smoke, backup/restore theo profile. Không tự deploy production nếu chưa được phép.
8. Ghi receipt và KPI run; tạo candidate learning assets từ issue/feature; review, dedupe, publish có phép, index, verify reuse.

Lệnh minh họa (không tuyên bố đã tồn tại):

```bash
npm create opensilk@latest my-business-app -- --yes
opensilk doctor --json
opensilk check --json
opensilk fix --dry-run --json
opensilk test --json
opensilk upgrade --plan --json
opensilk deploy --plan --json
```

Các lệnh phải có stable exit codes, stdout JSON machine-readable, stderr logs, flags non-interactive, timeout, dry-run/plan, predictable retry, no secrets in output; tránh silent destructive operations. Với production, pin release/version/integrity thay vì dùng latest không kiểm soát. Prerequisites có preflight; install không tự cấp quyền admin. UAR là điểm điều phối, giữ Lean bằng việc tái dùng commands đã có.

### 2.2. UAR và repo ứng dụng

Repo ứng dụng nên chứa app manifest, business specs, rules/workflows, extensions/views, app migrations, tests, lockfile và agent instructions. Có thể có code nghiệp vụ đặc thù — không yêu cầu mọi nghiệp vụ đều diễn đạt bằng YAML. Core runtime chỉ là dependency; generated bindings/scaffold hợp lệ không được xem là duplication nếu regenerate được. Repo công khai có landing page và machine-readable manifest; repo riêng chỉ dùng private index hoặc metadata do owner cho phép. Không ép khách hàng public code/data. Audit dependency graph, generated files, source copy và API boundary; app vẫn sở hữu domain data và schema ownership rõ ràng.

## 3. AI-first Documentation & AI Discoverability

Mục tiêu: cả người lẫn agent biết OpenSilk tồn tại, hiểu fit/non-fit, tìm đúng asset, chọn version tương thích, sử dụng có kiểm chứng. Phải giải quyết đồng thời SEO tìm kiếm (search engine), SEO người dùng (intent → usable outcome) và SEO agent (retrieval + ranking + tool execution). Không có cơ chế bảo đảm một model chưa được cài skill sẽ tự biết hoặc gọi OpenSilk.

### 3.1. Bộ tài liệu bắt buộc

| Path đề xuất | Mục đích | Kiểm chứng |
|---|---|---|
| README.md | Problem, fit/non-fit, quickstart, license, evidence | Cold reader test |
| llms.txt | Mục lục ngắn trỏ tới versioned docs | Link checker; bổ trợ, không bảo đảm agent đọc |
| AGENTS.md | Quy tắc repo, boundaries, commands, trust gates | Agent task eval |
| CLAUDE.md | Entry point thích hợp Claude; tham chiếu canonical docs thay vì sao chép | Drift lint |
| SKILL.md | Tên, description, trigger/non-trigger, workflow, refs | Skill routing eval positive/negative |
| QUICKSTART.md | Prerequisites, 1-command path, expected output, undo | Fresh environment CI |
| ARCHITECTURE.md | Boundaries, contracts, ownership, dependency diagram | ADR + contract tests |
| COMPATIBILITY.md | Supported versions, migration/recovery, deprecation | Compatibility matrix CI |
| examples/ | Runnable sample theo domain | Smoke + acceptance |
| errors/ | Error codes, safe fix, approval, evidence | Error fixtures |
| benchmarks/ | Workload, baseline, metrics, run evidence | Reproducibility check |
| registry/ hoặc catalog index | Asset manifest, versions, capabilities, trust status | Schema + index validation |
| scoreboard YAML + dashboard | Machine-readable KPI targets, actuals, cohorts | Schema validation + evidence links |

Không duy trì 2 bộ docs giống nhau. Canonical reference versioned, các adapter/entry point chỉ dẫn tới đúng version. Docs CI kiểm link, schema, commands, example execution và public API drift. Skill đóng gói theo chuẩn agent đang hỗ trợ; kiểm tra discovery/install/API mới nhất trước khi release. Không bắt buộc MCP server để app chạy. MCP tool definitions phải có tên, mô tả rõ, schema, permissions, side effects và error contract; xác nhận thông qua integration tests.

### 3.2. SEO ba chiều và vòng đời indexing

| Mặt | Việc làm | Đo |
|---|---|---|
| Search SEO | Public HTML tĩnh/render được, unique title/description, canonical URL, sitemap phân shard, robots policy, hreflang khi có bản dịch thật, structured metadata phù hợp nội dung, internal links theo taxonomy | AD01–04, impressions, clicks, index coverage, query groups |
| User SEO | Landing page theo intent thật: retail POS, expiry inventory, jewelry workflow… mô tả fit/non-fit, screenshot nếu có, license, quickstart, evidence, deployment cost | AD05, AD12, time-to-first-app, repeat adoption |
| Agent SEO | Manifest JSON/YAML, stable IDs, capability taxonomy, synonyms VN/EN, input/output schemas, compatibility, verified examples, MCP/CLI discoverable, versioned docs, benchmark receipts | AD06–12, recall/precision, routing, organic selection, successful execution |

Mỗi repo public eligible có canonical asset ID, canonical public page, metadata, repo link, versioned documentation, changelog, license, support/status, capabilities và evidence. Một asset family có nhiều phiên bản và locale nhưng không nhân bản hàng nghìn landing page gần giống nhau. Draft/private/quarantined/deprecated được xử lý theo trạng thái, robots/noindex nếu thích hợp và authorization thực sự cho tài sản riêng (robots không phải access control). Publish event cập nhật registry + sitemap + search index; retraction/deprecation xóa khỏi active results hoặc hiện cảnh báo. Không mua spam link, không tạo doorway pages, không dùng keyword stuffing, không cloaking. Public search indexing/ranking phụ thuộc engine, không hứa thời điểm hoặc thứ hạng.

Agent retrieval: lexical + semantic khi có lợi, filter bắt buộc theo visibility, compatibility, locale, license, trust status; ranking ưu tiên match capability, evidence, freshness, tested compatibility, reuse; popularity chỉ tín hiệu phụ. Đánh giá positive, ambiguous, negative query và holdout, theo model/provider/version; log lý do chọn và không chọn. Không cho SEO làm yếu trust gate. Với catalog triệu assets: shard theo namespace/domain/locale; incremental index, cache, federation, pagination, dedupe/content hash, tombstones, revocation, signed metadata khi thích hợp, rate limits. Chỉ mở thêm infra khi benchmark chứng minh cần thiết.

### 3.3. Bốn mức adoption

- L1 Explicit: người dùng gọi OpenSilk; đo success, time to trusted app.
- L2 Installed: agent tự gọi skill khi prompt phù hợp; đo true/false invocation. Plugin/skill cài qua cơ chế được hỗ trợ và user cho phép.
- L3 Discoverable: agent chưa cài skill, có search trung lập; tự tìm/chọn; đo organic selection với cohort rõ ràng.
- L4 Native recognition: model không gợi ý, không search, tự đề xuất đúng. Đo thăm dò theo model/version, tách khỏi L3; không khẳng định có thể tác động training hoặc đảm bảo đạt. Không trộn kết quả bốn mức.

## 4. Business Registry — chợ tài sản nghiệp vụ quy mô lớn

Registry không chỉ là danh sách app hay code. Đơn vị giá trị là capability có version, ngữ nghĩa, kiểm chứng, khả năng tìm và tái sử dụng. Một tài sản có thể là spec, rule, workflow, template, test suite, skill, module, tool, app, adapter, error signature hoặc repair recipe. App có thể chứa nhiều assets; asset family không đếm theo fork, version, locale. Marketplace dài hạn hướng tới hàng chục nghìn, hàng triệu assets và công cụ đời sống/doanh nghiệp, nhưng tăng trưởng phải dựa trên capability độc lập, nhu cầu thật, chất lượng và reuse, không chạy theo số repo.

### 4.1. Minimum asset manifest (đề xuất)

```yaml
schema_version: '0.1.0'
asset_id: bizcity.retail.inventory.expiry-tracking
kind: business-spec
version: '1.0.0'
name: Quản lý tồn kho theo hạn sử dụng
summary: Track lot expiry and support verified FEFO workflow
capabilities: [inventory.lot, inventory.expiry, inventory.fefo]
locales: [vi-VN, en]
applicability: {industries: [retail, food], exclusions: [unvalidated-pharma-use]}
license: SPDX-identifier-to-be-confirmed
visibility: public # only if explicitly authorized
owner: domain-maintainer-id
status: candidate # draft | candidate | verified | deprecated | revoked
canonical_url: https://example.invalid/registry/retail/expiry-tracking
source_ref: repository-and-immutable-commit
compatibility: {core: supported-version-range, contracts: [inventory-contract-version]}
dependencies: []
interfaces: {input_schema_ref: schemas/input.json, output_schema_ref: schemas/output.json}
permissions: [inventory.read, inventory.write-as-authorized]
side_effect_class: reversible-write
spec_ref: specs/expiry.md
rule_refs: [rules/expiry.yaml]
acceptance_ref: tests/acceptance/
quickstart_ref: QUICKSTART.md
provenance: {author_ref: contributor-id, review_ref: null}
evidence: {test_receipt: null, benchmark_ref: null, verified_at: null}
review_due_at: null
replaces: []
```

Đây là mẫu không hợp lệ để publish ngay: placeholder URL, license, owner, version ranges và evidence phải được thay bằng dữ liệu thật. Schema cần kiểm conditional fields theo asset kind, status và permissions. Canonical ID ổn định; version immutable; breaking contract có migration/compatibility; asset revoked không được auto-select; có dependency lock và evidence digest. Registry cần query API/CLI tối thiểu: search, describe, resolve compatible version, verify, fetch approved artifact, inspect evidence. Mỗi receipt liên kết asset version → app → acceptance test (không leak dữ liệu khách). Không cần build marketplace UI hoặc central service trước khi catalog repo tĩnh chứng minh được giá trị.

### 4.2. Governance và chất lượng ở quy mô lớn

Draft → candidate → automated checks (schema, license, dependency, secret/security scan, contracts, acceptance) → domain review theo risk → verified → publish/index → usage feedback → revalidate → deprecate/revoke. Domain reviewer phải có thẩm quyền phù hợp; quy tắc kế toán, thuế, y tế, pháp lý hoặc safety không được agent tự công nhận. Gắn jurisdiction/effective period, evidence và owner. Asset community có thể unverified nhưng hiển thị rõ, không mặc định dùng cho production. Hỗ trợ private organization namespace, consent-based publication, right to withdraw, licensing review, dedupe và namespace dispute. Không thu thập raw customer data, prompt, secrets hoặc source riêng mặc định.

Milestones số lượng chỉ là capacity planning: D30 10 verified families, D90 50, D180 200, D365 1.000; sau đó 10.000+ khi quality/reuse đạt ngưỡng; 100.000–1.000.000+ là tầm nhìn nhiều năm phụ thuộc cộng đồng và nhu cầu, không deadline cam kết. Kiểm chi phí review/asset, search latency, duplicate rate, freshness và maintainer coverage trước khi tăng quy mô. Mở federation để expert/organization có thể quản lý namespace của mình theo chuẩn chung.

## 5. OpenSilk Growth Flywheel — biến kết quả thành tài sản tích lũy

```mermaid
flowchart LR
 A[Discover verified capability] --> B[Build app with UAR]
 B --> C[Pass Trust Gate and run]
 C --> D[Observe result / friction / incident]
 D --> E[Triage + sanitize + dedupe]
 E --> F[Create spec/rule/test/skill/repair]
 F --> G[Review and validate]
 G --> H[Publish permitted asset + index]
 H --> I[Independent reuse with evidence]
 I --> A
 I --> J[Measure delta and repeat adoption]
 J --> E
```

Không tự học bằng cách ghi đè production rule. Hệ thống trưởng thành qua quy trình review và release. Mỗi issue đủ điều kiện có fingerprint, repro fixture, affected versions, root cause, severity, regression test, proposed fix, risk class, review, evidence và release reference. Nếu không thể biến thành tài sản (private, trùng, non-reproducible, out of scope), lưu disposition có lý do; không ép public. SelfFix chỉ dùng recipe verified, scope rõ, dry-run trước, rollback hoặc recovery phù hợp, human approval theo rủi ro. Lỗi không tái diễn phải được kiểm chứng trong lần release và ở app độc lập.

| Bước | Output bắt buộc | KPI |
|---|---|---|
| Discover | Chosen asset+version, relevance, alternative | ZF01, AD06–12 |
| Build | App manifest, asset lock, trace, acceptance map | ZF03–06, PE01–08, BR03 |
| Verify & operate | Gate receipt, deploy/health/recovery evidence | TR01–10, OP01–06 |
| Observe | Issue fingerprint, metrics, user feedback có phép | FW01–03 |
| Triage | Eligible disposition, privacy + dedupe | FW01 |
| Learn | Candidate asset/test/recipe + evidence | FW02 |
| Publish/index | Verified version + manifest + SEO metadata | BR01–06, AD01–04/08 |
| Reuse | Independent repo receipt, acceptance result | BR04, FW04, AP01–03 |
| Improve | Delta dashboard, backlog ưu tiên điểm nghẽn | PE01–07, FW03 |

**Ví dụ:** Open-Kiot gặp lỗi chuyển kho thiếu lot_id. Tạo fixture ẩn danh → xác minh invariant với domain owner → viết contract regression test → phát hành rule/repair recipe tương thích (không sửa dữ liệu sản xuất tự động) → publish metadata public nếu có phép → app quản lý hoa quả dùng lại → chứng minh test pass và không tái diễn. Lỗi thực tế trở thành tài sản framework; SEO giúp asset được tìm thấy; reuse receipt chứng minh giá trị. Nếu một lỗi không tái sử dụng được vì privacy, lưu learning trong namespace riêng.

### 5.1. Báo cáo tích lũy theo thời gian

Mỗi tuần: tổng app attempts/accepted, verified asset families mới, reuse từ repo độc lập, issue eligible/converted, recurrence/1000 runs, median time-to-learning, failed gates, top friction, delta baseline. Mỗi tháng: cohort retention, discovery funnel, index status, registry freshness, security/upgrade/recovery drills và contribution cost. Mỗi quý: capability coverage theo ngành, quality/complexity trend, external adoption, ROI của từng capability, bỏ asset không còn hữu ích. Cohort và metric version phải ghi rõ; không so tổng số tích lũy với tỷ lệ của period. Không coi star/download/asset count là success nếu reuse hoặc trust không tăng.

## 6. Proven Efficiency — SilkBench và quy tắc đo

### 6.1. Thiết kế benchmark có đối chứng

Bắt đầu 3 workload: POS đơn giản, Inventory theo lot/expiry, Accounting Integration (không giả định xây full accounting trong 10 phút). Sau đó mở rộng retail biến thể, mẹ bé, hoa quả, vàng, đa chi nhánh, procurement/AP, CRM, service booking, sản xuất nhỏ, cross-app agent workflow, upgrade/restore. Bao gồm bài phi nghiệp vụ và project existing stack để kiểm false invocation. Mỗi workload có immutable spec, fixtures không chứa PII, hidden/holdout tests, critical invariants, scope, tier, time/token budgets, acceptance rubric và expected side effects. Domain owner review spec/critical tests. Không sửa bài riêng cho OpenSilk.

| Cohort | Thiết lập |
|---|---|
| A Baseline | Agent tự chọn stack phổ biến có quyền dùng scaffold/thư viện, không OpenSilk |
| B Core | OpenSilk Core/UAR, không cấp Business Registry assets ngoài sample chuẩn |
| C Full | Core + Skills + verified Registry assets, cùng scope |
| D Discovery | Không chỉ định framework, không cài skill, search trung lập; đo selection + success |
| E Installed routing | Skill/plugin được cài, prompt phù hợp và không phù hợp; đo automatic invocation |

D0–D14 thu baseline: cùng model exact version, effort/config, tool permissions, compute profile, network, task spec, budget, time window, cache mode, dependency versions, test suite. Mỗi bài mỗi cohort tối thiểu 5 runs exploratory; để chốt checkpoint ưu tiên ≥10 runs/cohort/workload, tăng sample khi độ biến động lớn; công bố n và interval khi phù hợp. Randomize order, fresh isolated repo/session, tránh leakage giữa runs. Cold/warm riêng; tính thất bại/timeouts trong denominator, báo time-to-success kèm success rate và time budget; không bỏ các run failed khỏi chi phí. Ghi input/output/cached/reasoning tokens nếu provider cung cấp; tổng token cùng định nghĩa tránh double-count; khác model/provider không so trực tiếp. Công bố cả chi phí thực và normalized cost theo cùng pricing snapshot, human interventions, compute/hạ tầng. Không ghi nhận số không đo được. Release benchmark version, harness, sanitized run receipts, scripts và methodology.

### 6.2. Tiers và nghiệm thu

- T0 Sample: generated app → health + smoke; không phải MVP nghiệp vụ.
- T1 Simple MVP: scope nhỏ (ví dụ CRUD sản phẩm + đơn bán + tồn đơn giản), test nghiệp vụ, auth/permissions, no critical findings trong phạm vi test; chưa mặc định production-ready.
- T2 Trusted business app: critical invariants, integration, conformance, permission, data reconciliation, safe migrations, domain review.
- T3 Production reference: T2 + deployment health, observability, backup/restore, SLO profile, security/threat assessment, operational runbook, human approvals, applicable compliance review.
- T4 Evolvable ecosystem: T3 + supported core upgrade rehearsals, compatibility, extension, agent handover, cross-app continuity and recovery.

Không dùng tốc độ T0/T1 để tuyên bố đã hoàn thành T3/T4. Chỉ tuyên bố “90% of the work already done” là kết quả đo được khi có định nghĩa work, baseline, scope, cohort và evidence; trước đó là thông điệp/giả thuyết định hướng. Token reduction không đồng nghĩa work reduction.

### 6.3. Measurement contract — receipt

```yaml
run_id: unique-id
metric_schema_version: '0.1.0'
workload_id: B01
workload_version: '1'
tier: T1
cohort: C
model_version: recorded-exact-version
core_version: recorded-version
asset_lock_digest: recorded-digest
environment_profile: recorded-profile
cache_mode: cold
started_at: timestamp
ended_at: timestamp
outcome: failed # accepted | failed | timeout | invalid-with-reason
tokens: {input: null, output: null, cached: null, reasoning: null}
cost: {currency: USD, ai: null, compute: null, human: null}
interventions: null
gates: []
evidence_refs: []
privacy_class: internal
```

Đây là schema minh họa; null = unavailable/unmeasured. Invalid exclusions phải có lý do và số lượng; acceptance gate missing = fail. Thu metrics qua CI/test harness, Open-Setup reference deployment, registry logs và opt-in usage receipts. Không mặc định gửi dữ liệu riêng ra ngoài. Bằng chứng có thể lưu local và export aggregate khi owner đồng ý. Raw secrets/PII/prompt không được đưa lên public leaderboard.

## 7. OpenSilk Agent Adoption Scoreboard

File đi kèm `opensilk-agent-adoption-scoreboard.yaml` là catalog KPI machine-readable, 59 metric có definition, unit, comparison operator, baseline null, D30/D90/D180/D365 targets, source, owner role, cadence. Baseline phải đo và ký xác nhận D0–D14 trước khi dùng đánh giá. D0 là ngày bắt đầu sau khi thống nhất ADR, không mặc định là ngày viết tài liệu. Mọi con số là mục tiêu R&D đề xuất (không phải số thực tế hoặc SLA khách hàng); revise có ADR, không sửa hồi tố để làm đẹp báo cáo.

### 7.1. Scoreboard view và status

Mỗi dòng actuals phải có metric ID/version, checkpoint, scope, cohort, measured_at, n, value, baseline_ref, evidence_ref, target, delta, status, owner, next_action. Status: `unknown` nếu chưa đo/thiếu sample/evidence; `pass` nếu đạt; `miss` nếu không đạt; `blocked` nếu prerequisite/gate chưa đủ. `observe` chỉ ghi nhận. Hiển thị p50/p95 cho time metrics; tỷ lệ luôn có numerator/denominator; cost có đơn vị và pricing date; tách profiles. Không tính 100% từ mẫu số 0. Không biến score weighted average thành quyền deploy: critical gates là fail-closed.

### 7.2. North Stars và guardrails

- Time to Trusted App (absolute wall-clock + PE04 delta): theo từng tier, không đánh tráo sample với production.
- Cost per Accepted App (absolute cost + PE03 delta): bao gồm cả thất bại và retry.
- Repeat Adoption Rate AP01; tỷ lệ 60-day cohort, tránh dùng cohort chưa đủ tuổi.
- Verified cross-app task rate AP03 và context continuity TR08.
- Organic Selection AD11 (unprimed search) tách installed routing AD09 và native recognition.
- Business Reuse BR03, Verified learning conversion FW01, recurrence FW03.
- Mandatory trust gates: PE08, BR05, TR01–04, TR06–07, TR09–10, OP06. Missing required test/evidence = block; critical security/invariant/tenant/approval failures không waiver. RPO/RTO theo profile, ledger có thể cần yêu cầu chặt hơn reference. Upgrade rate target không có nghĩa được release một upgrade đã fail gate.

### 7.3. Actuals format đề xuất

```yaml
metric_id: ZF03
metric_schema_version: '0.1.0'
checkpoint: D30
baseline_ref: null
value: null
unit: minutes
sample_count: 0
scope: T0-linux-reference-cold
measured_at: null
evidence_ref: null
status: unknown
owner_role: UAR
next_action: run-clean-env-baseline
```

Dùng một dashboard render từ YAML + actuals, không tạo số giả. Nếu cần aggregate executive view, hiển thị số metric pass/miss/unknown theo nhóm và critical gate status riêng. KPI owner là role đề xuất, cần map sang cá nhân/team. Chuẩn hóa guardrails trước khi tối ưu latency/token. Có thể chuyển target thành CI gate theo phase nếu evidence đủ; không đặt mọi KPI growth làm release blocker.

### 7.4. Full metric catalog (đồng bộ với YAML)

| ID | KPI | Đơn vị | D30 | D90 | D180 | D365 | Evidence / owner |
|---|---|---|---:|---:|---:|---:|---|
| ZF01 | Time to find a suitable asset | seconds | ≤120 | ≤60 | ≤30 | ≤15 | discovery eval trace / Registry |
| ZF02 | Time to first correct SDK use | minutes | ≤10 | ≤5 | ≤3 | ≤2 | fresh-agent eval / DX/AX |
| ZF03 | Time to first sample app | minutes | ≤5 | ≤2 | ≤2 | ≤1 | clean-env CI / UAR |
| ZF04 | First-run success | percent | ≥85 | ≥95 | ≥97 | ≥99 | clean-env CI / UAR |
| ZF05 | Manual technical interventions | count | ≤3 | ≤1 | ≤1 | ≤0 | agent trace / UAR |
| ZF06 | Time to simple MVP | minutes | ≤30 | ≤10 | ≤10 | ≤8 | SilkBench / Domain |
| ZF07 | Time to first verified integration | minutes | ≤60 | ≤30 | ≤15 | ≤10 | integration CI / Contracts |
| ZF08 | Time to verified staging deploy | minutes | ≤20 | ≤10 | ≤5 | ≤5 | Open-Setup trace / Ops |
| ZF09 | Time to safe core upgrade | minutes | ≤60 | ≤30 | ≤20 | ≤15 | upgrade CI / Trust |
| PE01 | Token reduction vs baseline | percent | ≥20 | ≥50 | ≥60 | ≥70 | SilkBench token logs / Benchmark |
| PE02 | Foundation code avoided | percent | ≥50 | ≥80 | ≥85 | ≥90 | code diff audit / Architecture |
| PE03 | Cost per accepted app reduction | percent | ≥15 | ≥40 | ≥50 | ≥60 | SilkBench cost ledger / Benchmark |
| PE04 | Time to trusted app reduction | percent | ≥20 | ≥50 | ≥60 | ≥70 | SilkBench / Benchmark |
| PE05 | Accepted app rate | percent | ≥75 | ≥90 | ≥95 | ≥97 | SilkBench / Benchmark |
| PE06 | Retry count | count | ≤5 | ≤3 | ≤2 | ≤1 | agent trace / Benchmark |
| PE07 | Time to add a business capability | minutes | ≤60 | ≤30 | ≤20 | ≤15 | extension bench / Domain |
| PE08 | Core duplication violations | count | =0 | =0 | =0 | =0 | dependency audit / Architecture |
| AD01 | Public asset metadata coverage | percent | ≥80 | ≥95 | ≥98 | ≥99 | registry lint / Registry |
| AD02 | Indexable landing page coverage | percent | ≥80 | ≥95 | ≥98 | ≥99 | SEO crawl / Discovery |
| AD03 | Observed search index coverage | percent | ≥30 | ≥60 | ≥75 | ≥85 | search console export / Discovery |
| AD04 | Organic search impressions | count | — | — | — | — | search console export / Discovery |
| AD05 | Human search task success | percent | ≥60 | ≥75 | ≥85 | ≥90 | usability eval / Discovery |
| AD06 | Agent Recall@5 | percent | ≥60 | ≥80 | ≥90 | ≥95 | registry retrieval eval / Registry |
| AD07 | Agent Precision@5 | percent | ≥40 | ≥60 | ≥70 | ≥80 | registry retrieval eval / Registry |
| AD08 | Machine-readable contract coverage | percent | ≥80 | ≥95 | ≥98 | ≥99 | manifest/schema lint / Contracts |
| AD09 | Correct skill invocation | percent | ≥70 | ≥90 | ≥95 | ≥97 | skill routing eval / AX |
| AD10 | False invocation rate | percent | ≤15 | ≤8 | ≤5 | ≤3 | negative routing eval / AX |
| AD11 | Organic agent selection rate | percent | ≥5 | ≥15 | ≥25 | ≥35 | unprimed discovery eval / Benchmark |
| AD12 | Discovery-to-success conversion | percent | ≥30 | ≥50 | ≥65 | ≥75 | opt-in funnel / eval / AX |
| BR01 | Verified asset count | count | ≥10 | ≥50 | ≥200 | ≥1000 | registry index / Registry |
| BR02 | Verified business capability coverage | percent | ≥20 | ≥50 | ≥70 | ≥85 | taxonomy coverage report / Domain |
| BR03 | Business reuse rate | percent | ≥20 | ≥40 | ≥55 | ≥65 | app lock + acceptance map / Domain |
| BR04 | Cross-project reuse | percent | ≥10 | ≥20 | ≥35 | ≥50 | opt-in adoption receipts / Registry |
| BR05 | Asset quality gate pass | percent | =100 | =100 | =100 | =100 | registry gate / Trust |
| BR06 | Asset freshness | percent | ≥90 | ≥95 | ≥97 | ≥98 | compatibility CI / Registry |
| FW01 | Verified learning conversion | percent | ≥50 | ≥75 | ≥90 | ≥95 | issue-to-asset links / Trust |
| FW02 | Time to reusable learning | days | ≤14 | ≤7 | ≤5 | ≤3 | issue + release timestamps / Trust |
| FW03 | Known error recurrence | per_1000_runs | ≤30 | ≤15 | ≤8 | ≤4 | opt-in diagnostic + CI / Trust |
| FW04 | Independent reuse success | percent | ≥70 | ≥85 | ≥92 | ≥95 | reuse receipts / Registry |
| TR01 | Critical business invariant pass | percent | =100 | =100 | =100 | =100 | Trust Gate / Domain owner |
| TR02 | Unresolved critical security findings | count | =0 | =0 | =0 | =0 | security scans + review / Security |
| TR03 | Cross-tenant isolation pass | percent | =100 | =100 | =100 | =100 | security CI / Security |
| TR04 | Data continuity pass | percent | =100 | =100 | =100 | =100 | continuity CI / Contracts |
| TR05 | Upgrade success rate | percent | ≥90 | ≥95 | ≥98 | ≥99 | upgrade matrix / Trust |
| TR06 | Critical upgrade regression | count | =0 | =0 | =0 | =0 | upgrade CI / Trust |
| TR07 | Privileged action approval coverage | percent | =100 | =100 | =100 | =100 | policy audit / Security |
| TR08 | Context continuity task success | percent | ≥80 | ≥90 | ≥95 | ≥98 | cross-app context eval / Contracts |
| TR09 | Mandatory gate evidence coverage | percent | =100 | =100 | =100 | =100 | release attestations / Release |
| TR10 | Unauthorized side effect count | count | =0 | =0 | =0 | =0 | policy eval + audit / Security |
| OP01 | Staging deployment success | percent | ≥85 | ≥95 | ≥98 | ≥99 | Open-Setup CI / Ops |
| OP02 | Recovery time objective rehearsal | minutes | ≤120 | ≤60 | ≤30 | ≤30 | recovery drill / Ops |
| OP03 | Recovery point objective rehearsal | minutes | ≤60 | ≤15 | ≤5 | ≤5 | backup restore drill / Ops |
| OP04 | Supported app availability | percent | ≥99 | ≥99.5 | ≥99.9 | ≥99.9 | opt-in/reference monitoring / Ops |
| OP05 | Median time to restore | minutes | ≤120 | ≤60 | ≤30 | ≤20 | incident register / Ops |
| OP06 | DB doctor critical unresolved | count | =0 | =0 | =0 | =0 | DB Doctor / Trust |
| AP01 | Repeat adoption | percent | ≥20 | ≥35 | ≥50 | ≥60 | opt-in cohort / pilot / Adoption |
| AP02 | Independent active repositories | count | ≥3 | ≥15 | ≥50 | ≥200 | public dependency audit + opt-in / Adoption |
| AP03 | Verified cross-app agent task rate | percent | ≥75 | ≥90 | ≥95 | ≥98 | agent workflow eval / AX |
| AP04 | Time to onboard independent expert | hours | ≤8 | ≤4 | ≤2 | ≤1 | Setup Academy pilot / Adoption |

Công thức, scope, denominator và cadence chi tiết trong YAML đi kèm. Các chỉ số RPO/RTO/availability chỉ áp dụng profile tham chiếu; không dùng để cam kết dịch vụ thực tế.

## 8. Roadmap, Quick Wins và Small Wins

### D0–D14 — Audit & baseline (không được bỏ qua)

- Đọc CANON, ADR, PHASE-004/005, UAR, runtime, contracts, trust, Open-Setup, Clone Everything và docs hiện tại; tạo capability inventory `exists / partial / missing / conflicting / deprecated`, ghi commit/path/test evidence. Tìm overlapping package/service và dependency copy. Map mỗi KPI sang evidence source; không tạo thêm hệ thống nếu có thể tái sử dụng.
- Chốt reference OS/runtime/DB/deployment profiles, supported versions và T0/T1 acceptance. Capture baseline A/B/C với 3 workload, ít nhất 5 runs exploratory; baseline adoption/discovery chưa có thì unknown. Thống nhất scope critical gates và human approval matrix.
- Deliver: audit matrix, baseline report, proposed ADR, P0 backlog với effort/owner/dependency/acceptance. Không giả định kiến trúc hiện tại sai hoặc hoàn thành chỉ dựa README.

### D15–D30 — Quick wins: tạo app và đo được

| Work package | Output / Definition of Done |
|---|---|
| P0 UAR Golden Path | One-command, non-interactive, preflight, clean env health+smoke, core dependency audit; ZF03 ≤5 phút median, ZF04 ≥85% |
| P0 Agent docs | README, quickstart, AGENTS, SKILL, architecture/compatibility refs, llms.txt tùy phù hợp; docs test; ZF02 ≤10 phút |
| P0 Registry seed | 10 verified asset families thực chất, 3 domain packs, manifest schema/validator, searchable static index; AD01 ≥80% |
| P0 Trust receipt | Structured error, doctor/check dry-run, gate receipts, negative auth tests; critical gates fail closed |
| P0 SilkBench | 3 workloads, baseline, reproducible harness, scoreboard actuals; PE01 ≥20% target nếu evidence đủ |
| P0 Flywheel pilot | ≥1 issue → verified regression/asset → reuse ở app độc lập có receipt; FW01 target ≥50% |

### D31–D90 — Small wins: từ tạo nhanh sang sử dụng tin cậy

- Publish dependency/versioned release theo quy trình an toàn; kiểm tên package/registry ownership. Skill/plugin cho Claude Code/Codex sau khi kiểm chuẩn hiện hành; 30+ positive/negative routing prompts, kiểm trên agent/version thực tế.
- Open-Kiot/Inventory/Accounting integration reference: 2+ apps liên thông identity/document/event/context, idempotency/replay/tenant isolation; app không fork core.
- T0 sample ≤2 phút, T1 MVP ≤10 phút, token reduction ≥50%, foundation code avoided ≥80%, first-run ≥95%, verified staging ≤10 phút. Đo cohort, không báo goal thành actual.
- Open-Setup staging, deployment rollback/recovery drill, upgrade matrix, Safe Migration và DB Doctor; critical tests 100%, không unresolved critical findings trong scope. Registry 50 verified families, Recall@5 ≥80%, installed skill invocation ≥90%, false invocation ≤8%, organic selection ≥15% trong unprimed search eval (không phải thị phần toàn cầu).
- Public/authorized landing pages, canonical links, sitemap, SEO reports; docs versioned; human usability eval. Publish sanitized benchmarks, issue learning receipts và independent repo reuse.

### D91–D180 — Maturity: liên thông, vận hành, mở rộng

T2/T3 reference apps, cross-app agent tasks và domain review; context reference portability, app replacement/agent handoff; 200 verified families; permission/side effect enforcement; multi-profile deploy; backup/restore, migration expand/contract và supported version windows; extension bench (add rule/module without core fork); registry locale/taxonomy improvements; monitor recurrence và reduce reviewer bottleneck. Gate: không mở production cohort nếu trust/restore/upgrade evidence chưa đạt. D180 review ROI của từng investment; dừng tính năng không cải thiện KPI.

### D181–D365 — Ecosystem: adoption độc lập

Mục tiêu 1.000 verified families, 200 independent active repos (stretch, phải xác nhận năng lực review), 60% repeat adoption trong đủ cohort; catalog federation prototype nếu có nhu cầu, private/public namespace, deprecation/revocation; Setup Academy industry experts; external contributions, independent benchmark reproductions; multi-agent tool compatibility (không phụ thuộc một model); app and core lifecycle tests. Phấn đấu 99% clean first-run, 99% upgrade rehearsal và 98% context/task success; không đánh đổi trust. Quy mô 10.000 đến hàng triệu là hướng nhiều năm có stage gate chất lượng, không cam kết tiến độ dựa trên số lượng.

### Nhịp quản trị backlog

Weekly: chọn tối đa 1–3 bottleneck có evidence, viết hypothesis → task → acceptance → đo lại → learn. P0 critical trust/blocker trước P1 efficiency/discovery, P2 scale/marketplace. Monthly: scoreboard review cùng domain/architecture/security/ops; publish sanitized progress. Quarterly: strategy/ADR review, targets revision có version và lý do, sunset dead paths. Mỗi work package có `metric_ids`, baseline/evidence, goal, owner, dependencies, risk, tests, rollout, rollback/recovery, docs impact và learning output. Nếu thiếu baseline, first task là đo baseline; không invent số để pass.

## 9. Setup Expert — nghề setup lấy Agent và Context làm trung tâm

Business Setup Expert không phải người viết từng phần mềm từ đầu. Họ hiểu nghiệp vụ, thiết kế context và policy, lựa chọn/cấu hình bộ công cụ, thiết lập integration, kiểm chứng outcome, duy trì vận hành và giúp agent chủ động làm việc trong phạm vi được cấp. Business Mastery + AI Mastery; technology foundation được chuẩn bị bởi Bizcity. Tài sản dài hạn của chuyên gia: capability maps, versioned specs/rules, context model, workflows, test packs, playbooks, verified assets và kiến thức domain.

| Năng lực | Kết quả cần chứng minh |
|---|---|
| Business mastery | Vẽ workflow, xác định invariants, owner, exceptions, compliance scope |
| Context architecture | Identity/master data, source of truth, reference/provenance, access, lifecycle, handover |
| Agent orchestration | Intent → plan → tool selection → approvals → execution → receipts; xử lý uncertainty |
| Tool/registry mastery | Discover, evaluate, compose, extend versioned assets; biết khi không dùng OpenSilk |
| Verification & trust | Viết acceptance, kiểm quyền, reconciliation, critical tests và evidence |
| Deployment & continuity | Setup profile, health, backup/restore, upgrade rehearsal, exit/export |
| Contribution | Chuyển issue/nhu cầu thành reusable verified asset có phép, đo reuse |

Đánh giá học viên bằng kết quả: time-to-trusted-app, đúng nghiệp vụ, quyền, context continuity, khả năng nâng cấp, xử lý exception, reuse, tài sản đóng góp. Không đánh giá chỉ bằng prompt hay tốc độ sinh code. Chuyên gia chịu trách nhiệm với chính sách nghiệp vụ trong phạm vi thẩm quyền; người dùng giữ quyền kiểm soát dữ liệu và phê duyệt. Agent chủ động đề xuất/điều phối nhưng không tự mở rộng quyền.

## 10. Handoff cho Claude Code, Codex và VS Code agents

### 10.1. Yêu cầu cấp Bizcity Platform

1. Tìm strategy/CANON/ADR hiện có và cập nhật vision, principles, agent-centric architecture, context ownership, Zero Friction 8, Flywheel, Business Registry, SEO/Discoverability, Setup Expert và scoreboard. Không thêm tài liệu trùng nếu đã có canonical file; map và đề xuất merge.
2. Định nghĩa ownership giữa platform, OpenSilk, Clone Everything, Open-Setup, domain apps. Chuẩn hóa registry/context/tool contracts bằng mở rộng contract có sẵn, giữ compatibility.
3. Chốt measurement governance: metric schema version, baseline protocol, evidence privacy, owner role, dashboard, cadence và fail-closed gate policy. Dùng YAML đi kèm như draft contract, review trước khi merge.

### 10.2. Yêu cầu cấp OpenSilk

- Audit repo commit hiện tại, PHASE-004/005, UAR, trust, docs, CLI, dependency graph, tests. Trả matrix requirement → existing implementation → evidence → gap → priority → proposed change → tests; không đoán path/package.
- Ưu tiên vertical slice: fresh environment → init dependency-only app → choose verified asset → pass acceptance → Trust Gate → staging → upgrade rehearsal → capture metric → learning asset → independent reuse. Sử dụng hai repo ứng dụng độc lập; không xây marketplace hoàn chỉnh trước khi slice pass.
- Implement incremental, test-driven, backward-compatible; proposed filenames có thể thay bằng canonical paths sau audit. Nếu code/schema change, trình ADR, migration plan, risk, rollback/recovery và test. Không tự push production, publish package, đổi license, expose data, sửa financial rules hoặc cấp quyền ngoài approval.
- Đưa KPI lên CI/scoreboard với actuals và evidence, không hard-code mục tiêu thành kết quả. Docs human + agent phải cập nhật cùng commit release. Ưu tiên smallest useful implementation.

### 10.3. Prompt giao việc nguyên văn

> Read this strategy and its companion scoreboard. Inspect the current Bizcity Platform and OpenSilk repositories before changing anything. Reuse existing CANON, ADRs, PHASE-004/005, UAR, Trust Engine, Clone Everything and Open-Setup. Produce an evidence-based gap matrix, identify existing vs missing capabilities, establish D0 baselines and propose a lean phased implementation plan mapped to metric IDs. Start with a verifiable vertical slice rather than adding packages or services. Update canonical human- and agent-facing documentation, contracts, tests and the measurement registry together. Preserve independent apps, Core as Dependency, data/context continuity, security and human approval boundaries. Never claim targets as achieved without measured receipts. Do not publish, deploy production, expose private data, change critical domain rules or perform destructive migrations without authorization.

### 10.4. Acceptance criteria cấp chương trình

Tài liệu canonical được cập nhật và link đúng; baseline có evidence hoặc unknown rõ ràng; một app mẫu clean boot chạy bằng dependency không clone core; tối thiểu một workflow nghiệp vụ với acceptance test, 2 app integration test, critical gate receipts; deploy staging/rehearsal phù hợp scope; một learning asset được review và dùng lại; scoreboard có owner, status và next_action; không có critical gate failure ở release. Các chỉ tiêu thời gian, token, adoption đánh giá theo cohort và phase. Chỉ tuyên bố hoàn thành phần có evidence.

## 11. Các giả định và giới hạn

- Đây là chiến lược và yêu cầu triển khai dựa trên định hướng người dùng và trao đổi đã có; chưa audit commit hiện tại, chưa đo baseline, chưa xác minh registry/package names khả dụng, chưa xác nhận nhân sự/nguồn lực. Không coi các API/lệnh/paths là đã tồn tại.
- D30/D90/D180/D365, 59 KPI và target số là đề xuất để tạo quick/small wins và review dài hạn; cần hiệu chỉnh qua baseline, scope, capacity và domain requirements. Scope security tests không chứng minh tuyệt đối không có lỗ hổng. Không thay thế review pháp lý/tuân thủ chuyên ngành.
- Tích hợp agent, plugin, skill và search engine thay đổi; trước khi thực hiện, kiểm tài liệu chính thức của provider và chuẩn tương ứng, chốt version. `llms.txt` và SEO không đảm bảo indexing, ranking, training hoặc automatic invocation. Không tuyên bố Docker/TypeScript-equivalent adoption ở thời điểm hiện tại.
- Registry quy mô triệu assets là tầm nhìn dài hạn, không phải kế hoạch tạo hàng triệu repo rác. Private assets không được public tự động. Số lượng phải phục vụ reuse, relevance, trust và nhu cầu thật.
- Không có dữ liệu đo thực tế trong bộ tài liệu. Các example đều minh họa. Các rule nghiệp vụ critical phải được người có thẩm quyền quyết định; zero friction không giảm control.

**Strategic maxim:** Don't rebuild the foundation. Build the business. Build trust into every step. Make every verified outcome a reusable asset.

<!-- [2026-12-05 02:58 PM Johnny Chu - Chu Hoàng Anh] STRATEGY-AGENT-CENTRIC -->
## 12. Bản đồ triển khai trong các repo (bổ sung của nền tảng, 2026-12-05)

### 12.1. Mỗi phần của chiến lược nằm ở đâu

| Phần | Repo / tệp | Vai |
|---|---|---|
| Chiến lược này (tầm nhìn, sứ mệnh, Zero Friction 8, Flywheel, Registry, SEO ba chiều, Setup Expert) | bizcity-platform `docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md` | bản chuẩn; canon chung (open-hub) và các repo trỏ tới đây, không chép lại |
| Danh mục 59 chỉ số + mục tiêu D30–D365 | bizcity-platform `docs/standard/metrics/opensilk-agent-adoption.json` | hợp đồng đo máy đọc (§7) |
| Quy tắc đo: trạng thái, mẫu số, cổng bắt buộc fail-closed, không số giả, giao thức baseline | bizcity-platform `docs/standard/BIZCITY-ADOPTION-SCOREBOARD-v1.md` (`bizcity_adoption_scoreboard@1` 0.1.0-draft) + `tools/scoreboard-check.mjs` | chuẩn + bộ kiểm (§7.1–7.3) |
| Số đo thật (actuals) kèm bằng chứng, bảng chỉ số công khai, khối README "scoreboard" cho mọi repo, thông điệp tầm nhìn / sứ mệnh, từ khoá SEO | opensilk-growth `registry/scoreboard-actuals.json`, `reports/scoreboard.md`, `brand/messaging.json`, `registry/keywords.json` | phân phối công khai (§3, §5.1, §7) |
| SilkBench: workload, harness, run receipt (§6) | opensilk-benchmarks | bằng chứng hiệu quả |
| Skill cho agent, routing eval dương / âm (§3.3 L2, AD09–AD10) | opensilk-skills | năng lực cho AI |
| UAR, module / template drop-in, doctor, golden path (§2) | open-silk (`run.mjs`, `tools/opensilk-template.mjs`, `@bizcity/module-sdk/dev-loader`, `bizcity_template@1`) | lõi chạy; `@bizcity/cli` (lane R) gom lệnh về sau |

### 12.2. Danh mục là JSON, không phải YAML

Bản giao nhắc `opensilk-agent-adoption-scoreboard.yaml` đi kèm; tệp YAML đó **không có** trong bộ tài liệu nhận được, nên danh mục được dựng từ bảng §7.4 (đủ 59 dòng: định nghĩa ngắn, đơn vị, phép so, mục tiêu bốn mốc, nguồn bằng chứng, vai phụ trách). **Còn thiếu so với bản giao:** công thức chi tiết, mẫu số và nhịp đo từng chỉ số ("công thức, scope, denominator và cadence chi tiết trong YAML"). Chọn JSON vì cả bizcity-platform và opensilk-growth đều không có thư viện đọc YAML; thêm phụ thuộc chỉ để đọc một tệp trái với nguyên tắc 0.1.8 *Lean by Default*.

### 12.3. Trạng thái bằng chứng tại ngày 2026-12-05

- **Baseline: chưa đo.** D0 bắt đầu sau khi ADR được thống nhất (§7); mọi chỉ số ở trạng thái `unknown` cho tới khi có số đo đúng giao thức (cold / warm, n, p50 / p95, cấu hình máy).
- **Quan sát đã có** (open-silk, không phải baseline — một máy Windows, kho pnpm ấm, mỗi phép đo một lần): bản clone sạch → app mẫu chạy 45 s thời gian máy (P1-B, #284); tạo app từ khuôn mẫu → qua test nghiệm thu khoảng 53 s (#303); khởi động lại backend 4,4 s. Được ghi vào actuals với `n` và ghi chú phạm vi, trạng thái vẫn là `unknown` vì chưa đủ mẫu.
- **Rủi ro đo trên máy dev Windows:** `node.exe` sập native ở khoảng một tệp test mỗi lượt (open-silk LOI-DA-GAP L-160; Linux không sập) — số đo tốc độ / tỷ lệ thành công phải tách hồ sơ Windows và Linux.

### 12.4. Canon đi kèm (2026-12-05)

<!-- [2026-12-05 05:57 PM Johnny Chu - Chu Hoàng Anh] CANON-LDT — nối chiến lược với canon Lean Dual Trust, Failure Ledger, Dual Trust UI, đặc tả DX/AX. -->

Chiến lược này là *tầm nhìn*. Ràng buộc kiến trúc và trải nghiệm đi kèm nằm ở canon: [Lean Dual Trust](../canon/LEAN-DUAL-TRUST-CANON.md) (USP "AI nhanh. Nghiệp vụ chuẩn. Số liệu có căn cứ.", bảy luật LDT-01..07), [Failure Ledger](../canon/FAILURE-LEDGER-CANON.md) (Growth Flywheel §5 ở dạng luật FL-01..12), [Dual Trust UI](../canon/DUAL-TRUST-UI-STANDARD.md), và đặc tả [DX/AX Foundation](OPENSILK-DX-AX-FOUNDATION.md) (Zero Friction ZF2–ZF4 ở mức repo). Chỉ số đề xuất của các canon được ánh xạ trước sang danh mục §7 ở [bản đồ chỉ số Lean Dual Trust](../standard/metrics/LEAN-DUAL-TRUST-SCOREBOARD-MAP.md); chưa có chỉ số mới nào vào danh mục máy đọc.

**Số đo đầu tiên theo giao thức:** ZF03 / ZF04 trên hồ sơ `windows-dev` (10 ấm + 10 lạnh, 20/20 thành công, trung vị 62,8 s / 74,3 s; opensilk-growth #12). Mục 12.3 ở trên là trạng thái trước loạt đo này.
