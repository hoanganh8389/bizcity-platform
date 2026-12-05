---
id: BIZCITY-CANON-LDT-001
title: Lean Dual Trust
version: 1.0.0
status: proposed-for-repository-adoption
strategy_decision_date: 2026-12-05
scope: bizcity-platform
jurisdiction_priority: VN
normative: true
applies_to:
  - orchestrator
  - open-silk
  - open-ketoan
  - open-setup
  - clone-everything
  - universal-app-runner
  - business-registry
  - business-specs
  - skills
  - business-apps
---

<!-- [2026-12-05 05:57 PM Johnny Chu - Chu Hoàng Anh] CANON-LDT — chủ giao 2026-12-05: commit lên bizcity-platform định hướng Dual Trust (BIZCITY-CANON-LDT-001 1.0.0, proposed-for-repository-adoption), nguyên văn + §16 bản đồ áp dụng. -->
> **Bản chuẩn trên `main` của bizcity-platform** (R-FLOW-7: artifact, chat, nhánh chưa merge là bản làm việc). Thân tài liệu giữ **nguyên văn** bản chủ giao ngày 2026-12-05; mọi API, lệnh, đường dẫn, schema, ngưỡng trong đó là **đề xuất**, chưa phải mã đã có. Phần bổ sung của nền tảng nằm ở mục cuối (bản đồ sang cơ chế đang có, khoảng trống, việc từng repo).

# LEAN DUAL TRUST — Platform Canon & Orchestrator Requirements

**Small Core. Unlimited Business.**

**USP:** AI nhanh. Nghiệp vụ chuẩn. Số liệu có căn cứ.

**Định vị:** Built by AI. Trusted by Design. Made for Vietnam.

Tài liệu này ghi nhận định hướng đã chốt ngày 05/12/2026 và chuyển hóa thành yêu cầu chuẩn tắc đề nghị commit vào repository `bizcity-platform`. Sau khi được tích hợp và phê duyệt theo cơ chế quản trị của repo, orchestrator phải sử dụng tài liệu như một nguồn chính sách cấp platform khi lập kế hoạch, điều phối, review và nghiệm thu công việc giữa các repository. Các tên lệnh, đường dẫn tích hợp và ngưỡng mục tiêu cần đối chiếu hiện trạng; tài liệu không xác nhận chúng đã tồn tại.

## 1. Tầm nhìn và phạm vi

Bizcity ưu tiên Việt Nam. Mục tiêu dài hạn là khi người dùng yêu cầu AI Agent xây dựng, setup hoặc vận hành một ứng dụng nghiệp vụ tại Việt Nam, agent có thể khám phá, đánh giá và ưu tiên lựa chọn OpenSilk + Open-Kế toán nếu phù hợp, vì dễ sử dụng, nhanh, chuẩn, tin cậy và có bằng chứng.

Agent là trung tâm điều phối. Context là tài sản. Phần mềm là công cụ. Con người có thẩm quyền xác lập chính sách nghiệp vụ, quy tắc trọng yếu và phê duyệt theo phân quyền. LLM không phải nguồn sự thật tài chính.

**Small Core. Unlimited Business** có nghĩa hai core phải nhỏ, chuẩn, ổn định, còn không gian nghiệp vụ có thể mở rộng không giới hạn theo nhu cầu thực tế: cầm đồ, bán vàng, bán cơm, bán phở, bán hoa quả, bán quần áo, đến chuỗi hàng nghìn cửa hàng trong các ngành mẹ bé, nhà sách, nhà thuốc, siêu thị, kim khí và các lĩnh vực khác.

Danh sách ngành là tầm nhìn phát triển, không phải tuyên bố các ngành đã được hỗ trợ hoặc tuân thủ đầy đủ pháp luật. Ngành có yêu cầu chuyên biệt (ví dụ cầm đồ, vàng, dược phẩm) phải có chuyên gia, chính sách theo phạm vi và kiểm chứng riêng trước khi phát hành hoặc vận hành chính thức.

Không đặt mục tiêu xây một ERP bắt buộc, một LLM riêng, một database chung cho toàn bộ người dùng, hay một core chứa toàn bộ nghiệp vụ. Không ép mọi tác vụ tại Việt Nam sử dụng cả hai runtime. Chuẩn chung không đồng nghĩa triển khai tập trung.

## 2. Dual Trust: hai lớp nền tảng, không phải hai lớp phức tạp

| Lớp | Chủ sở hữu | Trách nhiệm canonical |
|---|---|---|
| Technical Trust | OpenSilk | Runtime, identity, security/RBAC, contract và schema, document/workflow infrastructure, migration, observability, self-check, compatibility, data/context continuity; các năng lực dùng chung phù hợp với phạm vi core. |
| Business / Financial Trust | Open-Kế toán | Accounting Kernel, bất biến kế toán, conformance, chính sách ghi nhận đã phê duyệt, ledger, khóa kỳ, evidence và truy vết; chuẩn nghiệp vụ tài chính Việt Nam theo phạm vi hỗ trợ. |
| Business Extensions | Business Registry, app/module | Spec, rule, policy, workflow, UI, MCP capability và tích hợp theo ngành; tham chiếu hai lớp trên, không nhân bản core. |
| Orchestration | bizcity-platform và agent | Khám phá, phân tích phạm vi, lựa chọn tài sản, điều phối công việc liên repo, kiểm chuẩn, thu thập bằng chứng và quản trị vòng đời. Không trở thành nơi ghi sổ hay runtime bắt buộc. |

```mermaid
flowchart TD
  H[Human Authority] --> A[AI Agent / Setup Expert]
  A --> R[Business Registry: Specs / Skills / Capabilities]
  R --> B[Independent Business Apps / Extensions]
  B -->|Financial intent: validated contract| K[Open-Kế toán: Lean Accounting Kernel]
  B -->|Shared technical contracts| S[OpenSilk: Lean Technical Core]
  K -->|Reuse technical foundation| S
  A -->|Authorized API / MCP| B
  A -->|Authorized API / MCP| K
```

Các mũi tên là quan hệ trách nhiệm logic, không bắt buộc đồng tiến trình, đồng database hoặc đồng phiên bản runtime. Open-Kế toán phải có thể tích hợp ứng dụng ngoài hệ sinh thái qua contract công khai phù hợp. Ứng dụng không có tác động kế toán không phải cài Accounting Kernel; nhưng phải khai báo applicability và vẫn tuân thủ Technical Trust khi tham gia chuẩn Bizcity.

## 3. Bảy luật bất biến của Lean Dual Trust

Các từ **MUST**, **MUST NOT**, **SHOULD** biểu thị bắt buộc, cấm và khuyến nghị có lý do. Orchestrator MUST kiểm tra từng luật khi đề xuất thay đổi core, tạo app, thêm nghiệp vụ hoặc phát hành asset.

| ID | Nguyên tắc (canonical) | Yêu cầu thực thi | Bằng chứng / điều kiện chặn |
|---|---|---|---|
| LDT-01 | **Zero Core Duplication:** Không xây lại năng lực của OpenSilk. | MUST khám phá capability hiện có trước khi thêm code. Open-Kế toán và app MUST tái sử dụng core/API/contract phù hợp; MUST NOT sao chép core vào repo khách hoặc tự tạo ledger chính thức thay thế. | Capability/reuse audit; dependency graph; diff và danh sách duplication có owner. Chặn duplication trái chuẩn chưa xử lý. |
| LDT-02 | **Minimal Kernel:** Core chỉ chứa những năng lực nền tảng thực sự cần thiết. | Chỉ đưa vào kernel các bất biến, nền tảng dùng chung hoặc enforcement cần nằm trong trusted boundary. MUST đánh giá extension trước. Không thêm dependency, service, abstraction hoặc schema vì dự đoán nhu cầu chưa được kiểm chứng. | Core admission decision/ADR; lý do boundary; impact footprint; phương án nhẹ hơn; test. |
| LDT-03 | **Business as Extension:** Nghiệp vụ đặc thù nằm ở module, policy, spec và skill. | MUST sử dụng extension point, registry, policy hoặc contract ổn định. Quy tắc chuyên ngành có owner, version, applicability, acceptance tests. Không biến core thành tập hợp điều kiện theo ngành. | Extension manifest; business tests; không có thay đổi kernel không cần thiết. |
| LDT-04 | **API/MCP First:** Không bắt buộc sử dụng giao diện Open-Kế toán. | Capability phải gọi được bằng API hoặc MCP phù hợp; các tool dùng cùng backend enforcement với UI. Tool có schema, quyền, side effects, evidence, lỗi rõ ràng. MCP là adapter, không là đường vòng bỏ qua nghiệp vụ. | API/contract tests; MCP schema và permission tests; headless scenario pass. |
| LDT-05 | **Pay for What You Use:** Chỉ khởi chạy và tải những thành phần cần thiết. | MUST hỗ trợ profile/capability chọn lọc; tránh cài hoặc khởi chạy toàn bộ ERP, module, service hay tài liệu context khi không cần. Không loại bỏ dependency bắt buộc của capability đã chọn. | Cold-start, RAM/CPU/disk, dependency/runtime inventory, module isolation tests. |
| LDT-06 | **Stable Contracts:** Mở rộng nghiệp vụ mà không phải liên tục sửa core. | MUST version contract, SDK, schema, policy; kiểm tra tương thích, migration, rollback/recovery, deprecation. Không thay đổi phá vỡ tương thích âm thầm. | Compatibility matrix, migration dry-run, snapshot/reconciliation tests, release notes. |
| LDT-07 | **Trust Without Bloat:** Không hy sinh tính chính xác, bảo mật và truy vết để đổi lấy sự gọn nhẹ. | MUST giữ các invariant, authorization, conformance, audit, idempotency, atomic posting và evidence bắt buộc. Ưu tiên cách thực thi đơn giản nhất đáp ứng kiểm chuẩn. | Technical & financial hard gates; zero unresolved blocking finding; evidence receipt. Tốc độ/footprint không được bù lỗi trust. |

### 3.1. Core Admission Rule

Mọi đề xuất đưa capability mới vào một trong hai kernel MUST trả lời:

1. Capability này thuộc Technical Trust hay Financial Trust? Ai sở hữu?
2. Nó đã tồn tại ở core, SDK, module, contract hoặc registry khác chưa?
3. Vì sao không thể triển khai bằng extension hoặc adapter với hợp đồng hiện có?
4. Nó có thực sự là invariant/cross-cutting foundation hoặc enforcement cần nằm trong trusted boundary không?
5. Chi phí tăng thêm về dependency, schema, API surface, footprint, context và migration là gì?
6. Có ca kiểm thử chứng minh nhu cầu và phương án đơn giản hơn đã được cân nhắc không?
7. Ai phê duyệt thay đổi và kế hoạch tương thích là gì?

Nếu không có đủ căn cứ: mặc định giữ ngoài core hoặc đánh dấu đề xuất chờ quyết định. Nếu thiếu extension point, ưu tiên thêm extension point tối thiểu thay vì đưa nguyên nghiệp vụ ngành vào kernel. Không bắt buộc phải có nhiều app sử dụng mới được triển khai invariant thiết yếu; tiêu chí là trách nhiệm và tính cần thiết, không phải số lượng caller đơn thuần.

## 4. Boundary của OpenSilk và Open-Kế toán

### 4.1. OpenSilk — Lean Technical Foundation

- Cung cấp nền tảng kỹ thuật chung theo contract và dependency có version.
- Tận dụng UAR, Trust Engine, các phase và năng lực đã có; không tạo thêm hàng chục package, registry, service chỉ vì tài liệu đề cập nhiều vai trò logic.
- Không đưa quy tắc định khoản, hệ thống tài khoản, thuế, giá vốn hoặc logic đặc thù ngành vào Technical Core.
- Cung cấp cơ chế kỹ thuật để các domain tự khai báo và kiểm chứng policy, contract, schema và quyền.

### 4.2. Open-Kế toán — Lean Financial Foundation

Core tối thiểu cần bảo đảm các trách nhiệm logic: Accounting Kernel là nơi duy nhất ghi sổ cái chính thức trong một book; double-entry; posting transaction; kiểm chuẩn đầu vào và policy đã phê duyệt; idempotency; khóa kỳ; lịch sử điều chỉnh; đối chiếu và evidence/traceability cần thiết. Vị trí triển khai cụ thể phải căn cứ kiến trúc hiện hữu, không suy diễn mỗi trách nhiệm thành một package mới.

Kho, giá vốn, công nợ, tài sản, CCDC, thuế, tiền lương, báo cáo và UI được tổ chức thành capability/module mở rộng theo scope. Không tách những phần cần atomicity hoặc enforcement thành dịch vụ rời rạc nếu làm yếu tính nhất quán. Module có thể tính toán/đề xuất nghiệp vụ nhưng không tự ghi sổ cái ngoài kernel.

Mọi giao dịch từ app đi theo contract đã thống nhất, ví dụ:

```text
Business document / event
  -> identity + document validation
  -> accounting_events (input, idempotent, versioned)
  -> Conformance Gate + approved posting policy
  -> Accounting Kernel + atomic ledger commit
  -> committed domain event / evidence (output)
```

`accounting_events` là đầu vào; sự kiện domain sau commit là đầu ra, không thay thế sổ cái. Local operational ledger, inventory movements, draft hoặc workflow history không được coi là bút toán chính thức. Khi thiếu dữ liệu, chưa phê duyệt hoặc không đạt kiểm chuẩn: buffer/quarantine/reject theo chính sách, không tự bịa số hoặc bypass gate.

Open-Kế toán MUST tái sử dụng nền kỹ thuật OpenSilk theo khả năng đã công bố. Không xây lại auth, RBAC, workflow runtime, migration infrastructure, MCP infrastructure hoặc các capability kỹ thuật đã có chỉ để tạo một phiên bản riêng. Thiếu capability chung thì orchestrator điều phối đúng owner.

### 4.3. Applicability và isolation

Mỗi asset MUST khai báo `accounting_applicability`: `required`, `conditional`, hoặc `not_applicable`; với điều kiện, giải thích, capability cần dùng, policy và test tương ứng. `conditional` phải được giải quyết trước khi kích hoạt luồng tài chính. Không dùng `not_applicable` để né ghi nhận nghiệp vụ đã có tác động kế toán.

Mỗi operation phải thuộc tenant/organization/book và quyền phù hợp. Tenant không mặc định đồng nghĩa pháp nhân hay book; quan hệ phải được cấu hình rõ. Chuỗi nhiều cửa hàng có thể có nhiều deployment/database và book theo cấu trúc tổ chức được duyệt, nhưng phải duy trì identity, contract, reconciliation và traceability xuyên suốt. Không cấp quyền cross-tenant mặc định.

## 5. Business Registry: tất cả Specs và Skills dựa trên Lean Dual Trust

Mỗi Business Asset phải thực hiện đủ sáu trách nhiệm phù hợp phạm vi: **Discover – Specify – Build – Setup – Operate – Prove**. Không chỉ là prompt hướng dẫn viết code. Asset phải giúp agent tìm thấy đúng nghiệp vụ, hiểu giới hạn, chọn đúng capability, setup dòng chảy, vận hành theo quyền và chứng minh kết quả.

Cấu trúc logic tối thiểu (tận dụng schema/thư mục có sẵn, không bắt buộc tạo từng file riêng):

| Thành phần | Nội dung cần có |
|---|---|
| Manifest + SEO | ID ổn định, phiên bản, tên tiếng Việt/Anh, từ khóa/intent/synonyms, ngành, jurisdiction, capability, giới hạn, license/provenance, owner. |
| Spec + Rules | Use cases, ngoại lệ, business rules, input/output, policy và căn cứ nghiệp vụ có người chịu trách nhiệm. |
| Build Skill | Discovery, reuse, UAR, extension points, compatibility, không copy core. |
| Setup Skill | Prerequisites, master data, mapping, policy, approval, role, workflow, dry-run, dữ liệu đầu kỳ, nghiệm thu, rollback/recovery. |
| Operation Skill | Công cụ API/MCP, schema, quyền, side effects, idempotency, evidence, failure modes, human escalation. |
| Dual Trust mapping | Technical contracts và accounting applicability; khi có tác động tài chính: chứng từ, event, posting policy, ledger/evidence, reconciliation. |
| Tests + Trust profile | Golden cases, negative cases, benchmark receipts, version/commit, phạm vi kiểm chứng, trạng thái và known limitations. |

Ví dụ manifest minh họa, không phải schema đang tồn tại:

```yaml
id: vn.retail.fashion
version: 0.1.0
status: draft
jurisdiction: VN
intents:
  vi: [quản lý cửa hàng quần áo, bán hàng thời trang, quản lý size màu]
  en: [fashion retail management, apparel inventory]
capabilities: [catalog.variants, retail.sale, inventory.movement]
trust:
  technical:
    foundation: open-silk
    compatible_versions: null
  business:
    foundation: open-ketoan
    accounting_applicability: required
    policies: []
    compatible_versions: null
skills: {build: null, setup: null, operate: null}
evidence: {status: not_measured, receipts: []}
limitations: [Phạm vi chính sách và kiểm thử chưa được xác nhận]
```

Không xuất bản trạng thái `verified` nếu chưa có evidence. Asset có thể ở draft/experimental để cộng đồng đóng góp nhưng không được quảng bá như đã đạt Dual Trust. Tài sản public phải được cấp phép, loại bỏ dữ liệu nhạy cảm; private assets và context của khách hàng không mặc định được thu thập hoặc công khai.

## 6. Orchestrator — luật điều phối thực thi

Orchestrator MUST nạp Canon này hoặc tham chiếu version chính xác trong quy trình điều phối. Không chỉ copy tài liệu vào repository rồi coi là đã tích hợp. Phải có điểm kiểm tra trước lập kế hoạch, trước thực thi thay đổi có tác động core và trước nghiệm thu/release. Tận dụng registry/gate hiện hữu; dùng rule validator deterministic nếu có thể. Chỉ dẫn agent không thay cho kiểm soát runtime/CI.

### 6.1. Quy trình chuẩn

```text
1. CLASSIFY INTENT     -> jurisdiction, domain, build/setup/operate, risk
2. DISCOVER & REUSE    -> existing specs, skills, capabilities, contracts, core
3. RESOLVE SCOPE       -> accounting applicability, owner, tenant/book, permissions
4. SELECT FOUNDATION   -> compatible versions, minimal runtime/modules, external adapter if needed
5. PLAN & ROUTE        -> correct repo, extension-first, evidence plan, explicit core ADR if needed
6. EXECUTE             -> authorized changes only; dry-run/approval where required
7. VERIFY DUAL TRUST   -> technical + applicable financial hard gates; reproducible receipts
8. PUBLISH & LEARN     -> update capability metadata, scoreboard, reviewed reusable assets
```

### 6.2. Routing matrix

| Yêu cầu | Repo/lớp chịu trách nhiệm chính | Điều kiện phối hợp |
|---|---|---|
| Runtime, identity, contract, migration framework, technical trust | OpenSilk | Không nhồi rule kế toán vào core. |
| Định khoản, policy, ledger, accounting invariant, khóa kỳ | Open-Kế toán | Tái sử dụng OpenSilk; review chuyên gia khi thay rule trọng yếu. |
| Nghiệp vụ ngành, UI, workflow riêng | App/Business Registry | Dùng spec/skill và contract chung; không fork hai core. |
| Bootstrap app, minimal profile | UAR theo repo owner hiện tại | Core as Dependency, version pin và smoke tests. |
| Deploy, backup, recovery | Open-Setup hoặc owner hiện hành | Trust Gate, môi trường và quyền được phép. |
| Discovery, agent skill, intent, SEO | Business Registry / Clone Everything theo owner hiện hành | Không tạo registry trùng nếu cơ chế sẵn có đáp ứng. |
| Canon, ưu tiên, dependency liên repo, scoreboards | bizcity-platform | Điều phối, không sở hữu logic ghi sổ hay nhân bản runtime. |

### 6.3. Kết quả bắt buộc của mỗi work item

Orchestrator phải có thể xuất record có cấu trúc, tối thiểu gồm:

```yaml
work_item: <id>
canon: BIZCITY-CANON-LDT-001@1.0.0
intent: <classified-intent>
mode: <build|setup|operate>
accounting_applicability: <required|conditional|not_applicable>
applicability_reason: <reason>
reused_assets: []
repo_owners: []
core_changes: []
core_admission_decisions: []
selected_capabilities: []
compatibility_evidence: []
required_approvals: []
rule_results: []
technical_gate: not_measured
business_gate: not_measured
performance_evidence: []
scoreboard_refs: []
new_reusable_assets: []
decision: pending
```

`rule_results` phải ghi kết quả từng LDT-01..07, lý do, evidence hoặc blocker. Trạng thái tối thiểu: `pass`, `fail`, `not_applicable`, `not_measured`. Một work item không có evidence không được mặc định `pass`. Với nghiệp vụ tài chính, `business_gate` không được `not_applicable`. Không để agent tự cấp quyền, thay policy, đăng bút toán, sửa/xóa lịch sử hoặc bỏ qua kiểm chuẩn trái policy.

### 6.4. Decision policy

- **PASS:** Tất cả hard gate áp dụng đạt, phê duyệt bắt buộc có đủ; cho phép tiến hành đúng phạm vi.
- **BLOCK:** Vi phạm invariant, quyền hạn, ledger integrity, core duplication trái chuẩn, migration gây mất dữ liệu, evidence bắt buộc thiếu hoặc rule nghiêm trọng chưa đạt.
- **REVIEW:** Thay đổi core, chính sách kế toán, contract breaking, ngành có yêu cầu pháp lý chưa xác nhận, phạm vi kế toán chưa rõ, hoặc ngoại lệ mục tiêu hiệu năng. Chuyển đúng owner/human authority.
- **EXPERIMENTAL:** Cho phép sandbox/draft trong phạm vi an toàn; không tự động được coi là production-ready hoặc verified.

Không có cơ chế ngoại lệ để bỏ qua hard gate trọng yếu khi phát hành chính thức. Với vấn đề hiệu năng/footprint chưa đạt mục tiêu, có thể có waiver được phê duyệt, có lý do, phạm vi và ngày hết hạn; không bù cho lỗi trust.

## 7. Zero Friction và AI Discoverability

Tám cấp độ Zero Friction phải được theo dõi dài hạn trên cả hai lớp: Discovery, Learning, Setup, Configuration, Business, Integration, Deployment, Upgrade. Mỗi cấp độ có Golden Path, bộ ca chuẩn, time/error metric và owner; tham chiếu OpenSilk Agent Adoption Scoreboard thay vì tạo hệ KPI trùng.

- **Discovery/Learning:** SEO tiếng Việt theo intent ngành và nghiệp vụ; metadata chuẩn, versioned docs, README, agent-facing skill index, capability manifest, trust evidence. Agent phải biết khi nào không dùng. `llms.txt` nếu có chỉ là tài liệu hỗ trợ, không bảo đảm được AI đọc.
- **Setup/Configuration:** CLI non-interactive theo profile tối thiểu, preflight, dữ liệu mẫu, cấu hình mặc định an toàn, lỗi machine-readable. Policy kế toán có ảnh hưởng trọng yếu phải được phê duyệt, không giả định mặc định đúng cho mọi doanh nghiệp.
- **Business/Integration:** tìm asset có sẵn trước khi viết; setup workflow và mapping qua hợp đồng; có end-to-end test và bằng chứng đối chiếu.
- **Deployment/Upgrade:** deploy plan, backup/restore, migration plan, compatibility, rollback hoặc forward-recovery phù hợp, kiểm tra snapshot và financial invariants trước/sau.

SEO agent là khả năng **tìm thấy + hiểu đúng + đánh giá bằng chứng + chọn đúng + thực thi được**. Phân biệt môi trường đã cài Skill (configured invocation), agent có quyền search (discovery) và organic recognition. Không tuyên bố có thể ép GPT/Claude/Codex tự động chọn Dual Trust trên mọi môi trường.

Repo khách hoặc app tạo từ UAR SHOULD chủ yếu chứa nghiệp vụ và tham chiếu dependency có version. Asset được phép công khai SHOULD có metadata, manifest và SEO theo intent; không yêu cầu public source code/dữ liệu khách để tham gia chuẩn nội bộ.

## 8. Lean Dual Trust Scoreboard — các chỉ số bắt buộc theo dõi

Đây là lớp yêu cầu bổ sung, tham chiếu/reuse KPI ID có sẵn trong OpenSilk Agent Adoption Scoreboard, Open-Kế toán Financial Trust Scoreboard và Vietnam Dual Trust Scoreboard. Các ID dưới đây là đề xuất logic; orchestrator phải map với ID canonical hiện tại trước khi tạo mới. Baseline tất cả = `not_measured` cho đến khi có evidence. Mục tiêu chưa phải kết quả thực tế.

| ID | KPI / cách đo | Mục tiêu ban đầu đề xuất | Loại |
|---|---|---|---|
| LDT-K01 | Core duplication: số capability core bị triển khai lại trái chuẩn trong phạm vi audit | 0 | Gate |
| LDT-K02 | Unused direct production dependencies đã xác minh | 0 hoặc loại bỏ theo review; không xóa dependency cần thiết | Lean |
| LDT-K03 | Mandatory modules/services ngoài dependency closure của profile | 0 | Lean |
| LDT-K04 | Cold-start Accounting Kernel mẫu, môi trường và fixture cố định, đến ready + smoke pass | p50 ≤60s; báo cáo p95 | Efficiency |
| LDT-K05 | Time to First Dual Trust App, từ lệnh init đến app mẫu vượt smoke/trust checks | p50 ≤2 phút; báo cáo p95 | Efficiency |
| LDT-K06 | Time to Trusted Setup, từ yêu cầu setup trợ lý kế toán trên dữ liệu mẫu đến kết quả có evidence | p50 ≤10 phút; báo cáo p95 | Efficiency |
| LDT-K07 | Token reduction = 1 − token OpenSilk/dual trust trên tác vụ thành công / token baseline tương đương | ≥50%; báo cáo cả failures và tổng cost/task | Efficiency |
| LDT-K08 | Extension-only rate = số feature ngành hoàn thành đúng không sửa kernel / số feature ngành hoàn thành | ≥95% dài hạn; báo cáo denominator | Lean |
| LDT-K09 | Runtime footprint: cold/warm RSS, CPU, disk, image/install size, startup, idle cost theo profile | Baseline D0; đặt budget sau đo; không regression vượt budget không review | Lean |
| LDT-K10 | Core surface: public APIs/contracts, direct deps, schema/table/index, số required services | Baseline D0; review mọi tăng trưởng không có căn cứ | Lean |
| LDT-K11 | Agent context footprint: token cần để hiểu và thực hiện golden task, gồm docs/tool definitions | Baseline D0; giảm theo release khi vẫn giữ accuracy | Lean |
| LDT-K12 | Critical technical tests (auth, tenant isolation, data integrity, security) pass / applicable | 100%; zero unresolved blockers | Hard gate |
| LDT-K13 | Critical financial invariant + golden tests pass / applicable | 100% | Hard gate |
| LDT-K14 | Official posting bypass/duplicate/unauthorized trong ca test | 0 | Hard gate |
| LDT-K15 | Document-to-ledger evidence traceability trên ca trọng yếu áp dụng | 100% | Hard gate |
| LDT-K16 | Upgrade continuity: sai lệch không giải trình/mất dữ liệu trong ca migration; critical regression | 0 | Hard gate |
| LDT-K17 | Agent retrieval Top-5: số intent phù hợp tìm đúng asset trong 5 kết quả / số intent phù hợp | ≥95% dài hạn trên suite định danh | Adoption |
| LDT-K18 | Correct configured invocation và false invocation trên suite positive/negative | ≥95% recall; ≤5% false-positive rate | Adoption |
| LDT-K19 | Organic selection: agent có search, chưa cài Skill, không nhắc brand, chọn đúng Dual Trust khi phù hợp | Đo D0 và tăng theo mốc; không áp dụng cho mọi prompt | Adoption |
| LDT-K20 | Unsupported official financial claims của agent trong bộ test | 0 | Hard gate cho phạm vi verified |
| LDT-K21 | Trusted Financial Task Rate = tác vụ tài chính hợp lệ đạt đúng kết quả/quyền/evidence/gate / tổng tác vụ hợp lệ | ≥95% mục tiêu sau baseline; không bỏ timeout/fail | Outcome |
| LDT-K22 | Confirmed Error-to-Asset Rate = lỗi xác nhận đủ điều kiện được chuyển thành asset reviewed / tổng lỗi đủ điều kiện trong cohort | ≥95% dài hạn | Flywheel |
| LDT-K23 | Repeat adoption: khách/Setup Expert dùng tiếp cho task/project mới đủ điều kiện | Đo theo cohort 30/90 ngày, tăng theo release | Outcome |

### 8.1. Measurement protocol

- Ghi commit, core/module/skill/model/policy versions, fixture/dataset version, hardware, config, run ID, số lần chạy, thời điểm và trạng thái.
- So sánh cùng yêu cầu, môi trường, quyền công cụ, acceptance criteria, dữ liệu, model và ngân sách; có baseline không dùng Dual Trust phù hợp, tách chi phí setup một lần và chi phí mỗi task.
- Báo cáo p50/p95 với sample size; tỷ lệ phải có numerator/denominator. Theo dõi cả lỗi, timeout, retry, abstention, human intervention; không loại thất bại khỏi mẫu chỉ để đẹp số liệu.
- Golden financial dataset cần review độc lập của người có chuyên môn; không để cùng một agent vừa viết logic vừa tạo oracle duy nhất. Evidence cần có phạm vi, trạng thái, ngoại lệ và cách kiểm lại.
- Các giá trị 100%/0 là điều kiện trên tập test hoặc phạm vi xác định, không phải chứng nhận tuyệt đối ngoài đời thực. Không dùng điểm tổng hợp để bù hard gate thất bại.
- D0 đo baseline. D30 xác định quick wins và budget tài nguyên dựa trên baseline. D90 đánh giá targets trên golden paths. D180/D365 review lại cùng cohort và mở rộng scope đã chứng minh. Không cam kết thời gian trước audit nguồn lực.

## 9. Dual Trust Growth Flywheel

```text
Real business intent -> Discover -> Build/Setup -> Operate
  -> Verify + measure -> Extract reusable knowledge -> Human review
  -> Publish versioned assets + SEO -> Reuse in next business intent
```

Mỗi vòng phải tạo ra tài sản có thể tái sử dụng hoặc evidence có ích, không phải thêm code vô điều kiện. Tách Technical Memory (OpenSilk: error signatures, repair recipes, migration tests, contracts, performance evidence) và Business Memory (Open-Kế toán/Registry: policy, rules, golden cases, exceptions, evidence mapping). Asset mới phải có provenance, owner, version, review, scope, compatibility và test phù hợp.

Mỗi lỗi đã xác nhận phải được xem xét chuyển thành tài sản kiểm chứng. Không đẩy dữ liệu khách hàng hoặc bí mật vào registry. Tái sử dụng thực tế, giảm recurrence và giảm cost/time per trusted task là bằng chứng bánh xe đang hoạt động. Số repository/asset chỉ là chỉ số phụ; chống spam, duplication và nội dung AI tự sinh không được kiểm chứng.

## 10. Small Core. Unlimited Business — Golden Paths theo quy mô

| Profile | Ví dụ | Cách mở rộng | Điều kiện trust |
|---|---|---|---|
| Micro | Bán cơm, phở, hoa quả | POS/thu chi đơn giản, capability tối thiểu, không cần toàn bộ ERP | Đúng phạm vi hộ/cá nhân/doanh nghiệp; ghi nhận và evidence phù hợp. |
| Specialized retail | Quần áo, vàng, cầm đồ | Variant, đặc tính tài sản, policy chuyên ngành, workflow riêng | Golden cases và chuyên gia xác nhận; không suy rộng rule ngành khác. |
| Multi-store | Mẹ bé, nhà sách, nhà thuốc, siêu thị, kim khí | Branch/warehouse, transfer, master data, inventory/cost, accounting integration | Identity/tenant/book mapping, idempotency, đối chiếu, quyền theo phạm vi. |
| Large chain | Hàng nghìn điểm bán trong một industry | Independent apps, partition/deployment theo nhu cầu, async integration khi phù hợp | Capacity/load/failure tests, backup/recovery, reconciliation, data/context continuity. |

Không chọn microservices, cluster lớn hay hạ tầng phức tạp cho cửa hàng nhỏ chỉ vì tầm nhìn chuỗi lớn. Không tuyên bố hỗ trợ hàng nghìn cửa hàng nếu chưa có load profile, test fault/recovery, SLO và evidence tương ứng. Mở rộng theo dữ liệu đo, giữ contract ổn định để app nhỏ và app lớn cùng chuẩn.

## 11. Business Setup Expert — mô hình triển khai

Setup Expert lấy agent làm trung tâm điều phối; chuyên gia ngành và người có thẩm quyền chịu trách nhiệm về policy, rule, setup, dữ liệu đầu kỳ, phê duyệt và nghiệm thu theo phân công. Agent dùng Spec/Skill/MCP để cấu hình và vận hành các công cụ trong quyền được cấp. Context gồm identity, trạng thái, lịch sử, policy và bằng chứng; không chỉ là chat history.

Năm dòng chảy ưu tiên tại Việt Nam: Procure-to-Pay, Order-to-Cash, Inventory-to-Cost, Record-to-Report, Evidence-to-Insight. Chứng minh một vòng hoàn chỉnh trước khi mở rộng hàng loạt ngành.

## 12. Yêu cầu tích hợp vào bizcity-platform

Đường dẫn đích gợi ý: `docs/canon/LEAN-DUAL-TRUST-CANON.md`. Nếu repo đã có canonical path/policy registry khác, dùng cấu trúc hiện có. Chỉ một bản canonical; tài liệu khác tham chiếu thay vì sao chép nội dung.

| Ưu tiên | Yêu cầu | Acceptance evidence |
|---|---|---|
| P0.1 | Audit `bizcity-platform`, OpenSilk, Open-Kế toán, UAR (PHASE-004/005), Trust Engine và các tài liệu canonical liên quan; lập gap/reuse map | File paths + commit refs + owner + existing/missing/partial; không xây trùng. |
| P0.2 | Adopt canon; cập nhật entry point/AGENTS.md/orchestrator rules và precedence với luật hiện có | Orchestrator tìm được canon version, rule IDs; test đọc policy và route đúng. |
| P0.3 | Tích hợp LDT-01..07 vào plan/review/release workflow, capability discovery, core admission và trust gate hiện có | Work-item receipts; test positive/negative; hard gate không bypass. |
| P0.4 | Đo baseline và mapping scoreboard hiện có; chọn minimal accounting + dual trust golden path | Raw receipts, reproducible script, report not_measured đúng nơi thiếu dữ liệu. |
| P0.5 | Kiểm chứng 1 app nghiệp vụ bán lẻ + 1 app không tác động kế toán, cùng chuẩn kỹ thuật | App mẫu dùng dependency; financial flow đi kernel; app non-financial không khởi chạy kernel; negative tests. |
| P1.1 | Chuẩn Business Asset manifest/SEO/Skill (build/setup/operate), mapping accounting applicability | Agent tìm asset, setup và chạy task trong scope; verified status dựa evidence. |
| P1.2 | Chứng minh dòng chảy liên app, upgrade, tenant isolation, reconciliation và trusted financial answers | Golden cases, before/after snapshot, policy approval, evidence receipts. |
| P1.3 | Chứng minh flywheel: một lỗi thật/ca tái lập thành asset, app khác tái sử dụng | Regression test, reviewed asset, reuse receipt, scoreboard delta. |
| P2 | Mở rộng ngành và quy mô dựa trên demand, chuyên gia, benchmark và operating evidence | Business adoption/retention, load tests theo profile, registry quality/reuse. |

### Definition of Done

Một work item chỉ hoàn thành khi:

- Scope, owner, capability reuse và accounting applicability được ghi rõ.
- Đánh giá đủ bảy luật Lean Dual Trust; core admission nếu có thay đổi kernel.
- Tests và evidence phù hợp phạm vi, hard gate áp dụng pass, phê duyệt đầy đủ.
- Không nhân bản core, không bắt buộc module/runtime ngoài nhu cầu, không phá contract hoặc làm mất lịch sử.
- Metadata/Skill/Spec có thể khám phá khi là tài sản registry; tài liệu human/agent đồng nhất về version.
- Có measurement receipt hoặc trạng thái chưa đo trung thực; không tự công bố kết quả.
- Có kế hoạch deploy/upgrade/recovery phù hợp nếu có ảnh hưởng runtime/data.
- Các reusable assets hoặc lý do không tạo asset được ghi nhận vào flywheel; không ép tạo asset rác.

## 13. AGENTS.md / Orchestrator entry-point snippet

Đề nghị tích hợp tham chiếu ngắn sau vào vị trí chỉ dẫn agent hiện có, không ghi đè quy tắc đang có nếu chưa review:

```text
For all business application work, read the canonical Lean Dual Trust policy
(BIZCITY-CANON-LDT-001) before planning. Vietnam is our primary market.
Discover and reuse existing capabilities before writing new code.
OpenSilk owns technical trust; Open-Kế toán owns financial trust.
Keep both kernels minimal. Business-specific logic belongs in extensions.
Resolve accounting applicability and use only required capabilities.
Never bypass authorization, conformance, accounting posting or evidence gates.
Route changes to the owning repository. Require core admission review for
kernel changes. Measure outcomes, publish versioned evidence and contribute
reviewed reusable assets. Do not claim verified results without evidence.
Small Core. Unlimited Business.
```

## 14. Prompt giao việc cho Claude Code / VS Code Orchestrator

```text
Adopt BIZCITY-CANON-LDT-001 into bizcity-platform.

Start with a repository audit. Find canonical strategy docs, orchestrator
instructions, registry schemas, cross-repo routing and existing scoreboards.
Inspect OpenSilk and Open-Kế toán references, UAR PHASE-004/005 and Trust
Engine if accessible. Record exact evidence and gaps; mark inaccessible
repos or unknown capability versions as blockers, not assumptions.

Preserve existing architecture and use existing mechanisms where suitable.
Integrate the seven normative Lean Dual Trust rules, core admission,
accounting applicability, evidence-based gates and business asset standard.
Make the orchestrator consume the canon and produce rule/decision receipts.
Map KPIs to existing scoreboards; measure D0 before claiming improvements.
Implement the smallest useful end-to-end golden path. Prove that a financial
app uses both trust layers without duplicated core and a non-financial app
does not need to run the accounting kernel.

Do not expand either kernel to satisfy an industry-specific request if an
extension can do it. Do not create extra packages/services/registries by
default. No direct ledger bypass, no implicit public sharing of customer
assets, no fabricated benchmark results. Human authority remains required
for critical accounting policies and other designated approvals.

Deliver: canonical doc adoption, repo/gap map, implementation plan, rule
integration, reproducible tests/receipts, scoreboard mapping, remaining
blockers and recommended next small win. Keep changes reviewable.
```

## 15. Canonical decision

**Dual Trust là USP. Lean là ràng buộc kiến trúc bắt buộc. Zero Friction là trải nghiệm. Proven Efficiency là bằng chứng. Business Registry là tài sản tích lũy. Orchestrator là cơ chế điều phối.**

Hai core càng trưởng thành phải càng ổn định và tinh gọn. Business Registry càng trưởng thành phải càng phong phú và đáng tin. Agent càng sử dụng phải càng nhanh, chính xác, có căn cứ và dễ thay thế công cụ mà không làm mất tính liên tục.

**Small Core. Unlimited Business.**


---

## 16. Bản đồ áp dụng trên nền tảng (bổ sung của bizcity-platform, 2026-12-05)

<!-- [2026-12-05 05:57 PM Johnny Chu - Chu Hoàng Anh] CANON-LDT — bản đồ LDT-01..07 sang luật / chuẩn / bộ kiểm đang có; chỗ còn thiếu; câu hỏi chờ chủ quyết. -->

§0–§15 ở trên là **nguyên văn** bản chủ giao ngày 2026-12-05. Phần này ghi cái **đang có thật** để orchestrator dùng lại thay vì dựng mới (LDT-01, FL-11). Trạng thái canon: **proposed-for-repository-adoption**: luật có hiệu lực điều phối từ khi vào `main`. Tên lệnh, đường dẫn và ngưỡng trong §0–§15 vẫn là đề xuất cho tới khi có mã và bằng chứng.

### 16.1. Bảy luật ↔ cơ chế đang có

| Luật | Cơ chế đang có (dùng lại) | Bằng chứng / bộ kiểm hiện có | Còn thiếu |
|---|---|---|---|
| LDT-01 Zero Core Duplication | [CHUAN-TAI-SU-DUNG-NANG-LUC](CHUAN-TAI-SU-DUNG-NANG-LUC.md) (bậc thang 0–6), [`bizcity_core_first@1`](../standard/BIZCITY-CORE-FIRST-v1.md), [`bizcity_template@1`](../standard/BIZCITY-TEMPLATE-v1.md) R-TPL-7 | open-silk TPL-5 (khuôn mẫu không trỏ đường tương đối vào lõi); chỉ số PE08 = 0 trên hai khuôn mẫu (opensilk-growth actuals) | kiểm phụ thuộc trên repo app (open-ketoan, open-cake, open-kiot) |
| LDT-02 Minimal Kernel | open-ketoan R-KER-2 (mức K0–K3), R-KER-8, bậc thang mở rộng (AGENTS.md); [KE-HOACH-GOI-CHUNG](KE-HOACH-GOI-CHUNG-BIZCITY-PLATFORM.md) R-PLAT-* | dấu R-SIG trên tệp framework; ADR theo VERSIONING §5 | mẫu "core admission decision" chung (§3.1) cho cả hai lõi |
| LDT-03 Business as Extension | [`bizcity_module@1`](../standard/BIZCITY-MODULE-v1.md), [`bizcity_extension@1`](../standard/BIZCITY-EXTENSION-v1.md); open-ketoan ADR-0024 (`modules/<key>/`, `phan-he/` đóng băng) | `npx bizcity module check`; open-silk module drop-in + `@bizcity/module-sdk/dev-loader` | trường `accounting_applicability` trong manifest (§4.3) |
| LDT-04 API/MCP First | [`bizcity_action@1`](../standard/BIZCITY-ACTION-v1.md) (một action ⇒ REST + MCP + React + sự kiện), [`bizcity_mcp@1`](../standard/BIZCITY-MCP-v1.md) | open-ketoan `defineAction` + `expose.mcp`; open-silk `core/actions.ts` (dry-run, biên nhận) | test headless chung cho hai lõi |
| LDT-05 Pay for What You Use | UAR `runner.profile` + vòng đời module bật / tắt (open-silk `docs/uar/20-HOP-DONG.md`, `core/module-lifecycle.ts`) | `core.module.list` (health, enabled, requiredBy) | đo footprint (LDT-K09), kiểm "app không kế toán không khởi chạy kernel" (P0.5) |
| LDT-06 Stable Contracts | [`bizcity_release@1`](../standard/BIZCITY-RELEASE-v1.md), contracts có phiên bản, migration không sửa tệp đã chạy | open-ketoan SC-DATA-1, `so-tiep-theo.mjs`; open-silk khoá `modules.lock.json`, `bizcity.template.lock.json` | ma trận tương thích chung (TR05 / TR06) |
| LDT-07 Trust Without Bloat | bốn câu không thương lượng của open-ketoan (sự việc → luật định khoản → `ledgerService.post`, sổ chỉ thêm, `AccountResolver`), [`bizcity_evidence@1`](../standard/BIZCITY-EVIDENCE-v1.md), [`bizcity_security@1`](../standard/BIZCITY-SECURITY-v1.md) | open-ketoan `selfcheck --strict`, `doi-chieu-ke-toan.sql`; open-silk biên nhận `{evidenceId, hash, at}` mỗi lần ghi | gom cổng cứng thành một biên nhận work item (§6.3) |

### 16.2. Quyết định của chủ (câu 1–2) và câu còn mở

<!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] CANON-LDT — chủ chốt 2026-12-05 ("đồng ý"): câu 1 và câu 2 theo đề xuất. -->

1. **§3.1 với open-ketoan R-KER-8: đã chốt 2026-12-05.** §3.1 nói số app sử dụng không phải tiêu chí duy nhất để nhận một bất biến thiết yếu vào kernel; R-KER-8 của open-ketoan đòi "≥ 2 phân hệ cần". **Chốt:** R-KER-8 giữ nguyên cho *năng lực* mới; *bất biến / enforcement* trong vùng tin cậy được nhận vào kernel khi có ADR trả lời đủ bảy câu §3.1, không cần đủ hai phân hệ. Việc kèm theo: open-ketoan ghi ngoại lệ này cạnh R-KER-8 (PR tài liệu của open-ketoan).
2. **Chỗ đặt biên nhận work item (§6.3): đã chốt 2026-12-05.** **Chốt:** một tệp JSON cạnh PR (vd `docs/receipts/<work-item>.json`), kiểm bằng một công cụ ở repo này; không dựng dịch vụ mới. Công cụ và schema chưa làm (việc kế tiếp, kèm thẻ chấm review core ở [bản đồ chỉ số](../standard/metrics/LEAN-DUAL-TRUST-SCOREBOARD-MAP.md) §3).
3. **Ánh xạ LDT-K01..K23** sang danh mục chỉ số: ở [bản đồ chỉ số Lean Dual Trust](../standard/metrics/LEAN-DUAL-TRUST-SCOREBOARD-MAP.md). Chỉ số mới chưa vào danh mục máy đọc cho tới khi có ADR (quy tắc của `bizcity_adoption_scoreboard@1`).

### 16.3. Repo nào phải sửa gì

| Repo | Việc | Khi nào |
|---|---|---|
| open-silk | AGENTS.md trỏ canon này (§13); `accounting_applicability` trong manifest app / template; View Framework theo [Dual Trust UI](DUAL-TRUST-UI-STANDARD.md) | đợt rollout canon (chủ chốt: làm cùng khối README scoreboard) |
| open-ketoan | AGENTS.md trỏ canon này; mẫu core admission vào ADR mới; trả lời câu 16.2.1 | cùng đợt |
| opensilk-growth | thông điệp USP "AI nhanh. Nghiệp vụ chuẩn. Số liệu có căn cứ." vào `brand/messaging.json` khi chủ duyệt câu chữ | khi chủ duyệt |
| opensilk-benchmarks | LDT-K04 / K05 / K06 thành workload đo được | sau baseline SilkBench |
