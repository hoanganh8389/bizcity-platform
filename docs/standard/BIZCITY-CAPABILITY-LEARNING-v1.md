# `bizcity_capability_learning@1` — Sổ học năng lực (Capability Learning Ledger)

<!-- [2026-12-06 08:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01 — chuẩn mới, trụ cột T1 cạnh bizcity_core_first@1 (Q-CLL-1). Chủ giao đặc tả CLL 0.1 (2026-12-06) và duyệt Q-CLL-1…4 theo báo cáo kiểm kê PHASE-004 · 20. Dùng lại Core Admission của LDT §3.1, vòng đời học của Failure Ledger, biên nhận work item của LDT §6.3; không dịch vụ, bảng, gói hay registry mới. -->

<!-- [2026-12-06 08:30 PM Johnny Chu - Chu Hoàng Anh] CLL-01b — 0.2.0-draft, chủ chốt Q-CLL-5…7 (2026-12-06): phạm vi chỉ repo dùng lõi open-silk (repo PHP / WordPress ngoài phạm vi); mảnh biên nhận bắt buộc khi PR chọn A / B / C hoặc chạm lõi; nhóm Lõi xử lý ca theo nhịp rà PR, chủ dự án duyệt CAP-2 / CAP-3. -->

<!-- [2026-12-06 08:50 PM Johnny Chu - Chu Hoàng Anh] CLL-02 — 0.3.0-draft: schema máy đọc + vector (12 đúng / 40 sai), SC-CLL-1 chạy được; quan sát có thêm case_ref, status chỉ observed / triaged. -->
<!-- [2026-12-06 09:40 PM Johnny Chu - Chu Hoàng Anh] CLL-04 — 0.4.0-draft: SC-CLL-1…4 chạy được trên repo thật (--repo / --strict / --collect / --report), nhận phạm vi theo ghim lõi open-silk, báo cáo tất định có mã băm; đang ở nấc 1 (chỉ báo cáo). -->
<!-- [2026-12-06 10:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01c — 1.0.0, chấp nhận: chủ duyệt văn bản 2026-12-06 ("duyệt còn lại"), cùng nhận lane CLL-05 ở open-silk và nhận LOCAL làm bằng chứng khi Actions khoá. Bỏ hậu tố -draft; tên trường schema từ nay đóng băng trong @1. -->

> **Phiên bản:** 1.0.0 · 2026-12-06 · **Trạng thái:** **Chấp nhận** — chủ duyệt văn bản 2026-12-06 · Chuẩn đã chấp nhận ≠ repo đã áp dụng: đang ở nấc 1 (§8), chưa repo nào có bản ghi · **Trụ cột:** T1 (cạnh [CORE-FIRST](BIZCITY-CORE-FIRST-v1.md))
> **Đứng dưới:** [Lean Dual Trust](../canon/LEAN-DUAL-TRUST-CANON.md) (LDT-01 Zero Core Duplication, §3.1 Core Admission, §6 orchestrator) · **Đứng cạnh:** [Failure Ledger](../canon/FAILURE-LEDGER-CANON.md) · [chuẩn tái sử dụng năng lực](../canon/CHUAN-TAI-SU-DUNG-NANG-LUC.md)
> **Phase:** [PHASE-004](../phases/PHASE-004-CAPABILITY-LEARNING/README.md) · **Máy đọc:** [`schema/capability-learning/capability-learning.schema.json`](../../schema/capability-learning/capability-learning.schema.json) + [vector](../../schema/capability-learning/vectors/capability-learning.vectors.json) · **Kiểm:** `node tools/capability-check.mjs` (SC-CLL-1…4, §8) · **Báo cáo:** [docs/learning/BAO-CAO.md](../learning/BAO-CAO.md) (tệp sinh). Chưa repo nào có bản ghi; "ĐẠT" trên repo không bản ghi **không** có nghĩa là đã áp dụng.

## 0. Một câu

**Làm app mà thấy năng lực thiếu, mã trùng, điểm mở rộng bất tiện, cách làm đáng dùng lại hay nhu cầu sửa lõi thì để lại một dấu vết có cấu trúc — được phân loại, có người quyết, theo tới khi tài sản được app khác dùng lại thật hoặc có quyết định giữ ngoài lõi.**

Failure Ledger giúp hệ ít sai; sổ học năng lực giúp hệ ít phải làm lại. Lõi không cần lớn hơn; tài sản dùng lại được phải nhiều hơn, dễ tìm hơn.

## 1. Phạm vi

| Là | Không là |
|---|---|
| tài sản tri thức kỹ thuật / nghiệp vụ có cấu trúc, JSON trong Git, có phiên bản | sổ kế toán, log chạy, issue tracker mới, kho dữ liệu khách, engine AI riêng |
| ghi khi có **tín hiệu học** (§3) ảnh hưởng tái sử dụng, kiến trúc, bộ kiểm hay chất lượng tài sản | ghi mọi thao tác nhỏ, mọi PR |
| bản ghi ở repo nguồn + ca / quyết định ở repo này + chỉ mục sinh | dịch vụ, bảng SQL, broker, dashboard chạy nền, CSDL vector, phụ thuộc mới |

**Repo trong phạm vi (Q-CLL-6):** chỉ repo **dùng lõi open-silk** — open-silk tự thân, bizcity-platform (giữ ca), và repo app ghim gói `@bizcity/*` từ bản phát hành open-silk (trong `package.json` hoặc `opensilk.lock.json`). Kiểm kê 2026-12-06: open-ketoan (lõi v0.7.8), open-cake (v0.7.4), open-kiot (v0.7.7). Repo PHP / WordPress (bản `bizcity-open-kiot` cũ, plugin `bizcity-*`) **ngoài phạm vi**: không ghi biên nhận, quan sát hay ca CLL, bộ kiểm không quét; khi một repo chuyển sang lõi open-silk thì vào phạm vi từ PR chuyển đó.

**Bốn tài sản, bốn câu hỏi, không chép nội dung của nhau** — CLL chỉ giữ mã và liên kết tới chúng:

| Tài sản | Câu hỏi | Chủ |
|---|---|---|
| Failure Ledger | sai gì, gốc lỗi, sửa và phòng tái diễn ra sao? | theo [FL canon](../canon/FAILURE-LEDGER-CANON.md) |
| **CLL** | học được gì, thiếu năng lực gì, dùng lại / điều phối ra sao? | repo nguồn ghi quan sát; **repo này** giữ ca, quyết định, chỉ mục |
| Sổ năng lực | năng lực nào thực sự có, hợp đồng và phiên bản nào? | chủ năng lực: open-silk `core.meta.registry` (facade chỉ đọc), open-ketoan `bizcity-standard.json` |
| ADR | vì sao một quyết định kiến trúc được nhận / bác? | repo có thẩm quyền theo canon |

## 2. Ba bản ghi (Q-CLL-2)

| Bản ghi | Khi nào | Ở đâu | Chủ |
|---|---|---|---|
| **Mảnh `capability_learning`** của biên nhận work item | **bắt buộc** khi PR chọn đường A, B hoặc C ở ô "Lõi hay app?", hoặc chạm thư mục lõi (open-silk `packages/*`; ở repo app: `src/core-candidate/`) — Q-CLL-5; PR khác không cần mảnh này | trong biên nhận `docs/receipts/<work-item>.json` ([LDT](../canon/LEAN-DUAL-TRUST-CANON.md) §6.3, chỗ đặt chốt §16.2.2), cạnh mảnh `failure_ledger` | repo nguồn |
| **Quan sát** (observation) | chỉ khi có tín hiệu học thật (§3) | `docs/learning/obs-<NNNN>.json` ở repo nguồn, **một tệp một quan sát** (tránh xung đột) | repo nguồn |
| **Ca** (case) | khi repo này phân loại một hay nhiều quan sát cùng năng lực | `docs/learning/cases/cll-<NNNN>.json` ở bizcity-platform | bizcity-platform |

Chỉ mục và báo cáo là **bản sinh** từ ba bản ghi trên, không sửa tay số liệu. Bằng chứng (test, commit, release) nằm ở repo thực hiện; ca chỉ giữ liên kết cố định theo SHA / tag.

Hình chính thức của ba bản ghi là ba định nghĩa trong schema: **`CapabilityLearningFragment`** (mảnh biên nhận), **`Observation`** (quan sát), **`Case`** (ca, gồm `Decision`). Tên trường dưới đây khớp schema; ví dụ này được `capability-check --self-test` kiểm, sửa chữ ở đây mà lệch schema là bộ kiểm báo.

- Quan sát chỉ có `status` = `observed` hoặc `triaged`; `triaged` phải có `case_ref` và nguồn kiểm chứng được (`source.ref` là SHA hoặc `source.work_item`). Các bậc cao hơn là trạng thái của **ca**.
- Ca không bao giờ ở `observed`; mỗi bậc §5 cần trường bằng chứng tương ứng (`evidence_refs`, `asset_refs`, `adoption_refs`), `merged` / `superseded` phải trỏ ca kia.
- Schema chỉ kiểm **hình**. Kiểm **nghĩa** (bằng chứng `skip` / `unknown` không đủ cho `verified`, app nguồn tự dùng lại không tính, liên kết tồn tại, không vòng `aliases`) là SC-CLL-2…3 (§8).

**Mảnh biên nhận** (minh hoạ):

```json
{
  "capability_learning": {
    "applicability": "applicable",
    "reason": null,
    "searched": ["core.meta.registry: list", "open-silk CHANGELOG 0.9", "docs/learning/cases"],
    "core_first_route": "B",
    "core_change": "unknown",
    "reused_assets": [],
    "observation_refs": ["open-ketoan:obs-0001"],
    "case_refs": [],
    "admission_ref": null,
    "cleanup": []
  }
}
```

`applicability`: `applicable` · `not_applicable` (phải có `reason` — dùng khi PR đã chọn A / B / C nhưng không có gì để ghi thêm, vd C thuần nghiệp vụ không tra được gì liên quan). `core_first_route`: `A` · `B` · `C` · `none`. `core_change`: `yes` · `no` · `unknown` — **không đổi `unknown` thành `no`**.

### 2.1. Định danh

- Quan sát: `<repo>:obs-<NNNN>`, duy nhất trong repo nguồn, do repo nguồn cấp; không tái dùng số đã xoá.
- Ca: `cll:<NNNN>`, duy nhất ở repo này, chỉ repo này cấp (khác khuôn mã gói việc `CLL-NN` — Q-CLL-3).
- Tên tệp bỏ tiền tố repo và đổi `:` thành `-` (dấu `:` không hợp lệ trong tên tệp Windows): `open-ketoan:obs-0001` ⇒ `docs/learning/obs-0001.json`; `cll:0001` ⇒ `docs/learning/cases/cll-0001.json`. Trường `id` trong tệp giữ mã đầy đủ.
- `capability_key`: `<nhóm>.<tên>` như định danh năng lực ở [chuẩn tái sử dụng](../canon/CHUAN-TAI-SU-DUNG-NANG-LUC.md) §1 (vd `view.form.extension`, `item.lot`); ổn định, không chứa tên khách; đổi khoá ⇒ giữ `aliases`.

## 3. Tín hiệu học — khi nào ghi quan sát

| `trigger` | Dấu hiệu |
|---|---|
| `duplicate` | đang viết / đã viết thứ mà lõi hoặc app khác đã có |
| `not_found` | không tìm ra năng lực dù có thể đã có (tài liệu, skill, khám phá kém) |
| `foundation_gap` | thiếu bất biến / enforcement cần nằm trong vùng tin cậy |
| `extension_gap` | nhu cầu phổ thông nhưng điểm mở rộng / hợp đồng hiện có không đủ |
| `shared_business` | nghiệp vụ cùng nghĩa ở nhiều app, không cần kernel |
| `pattern` | cách làm tốt đã nghiệm thu, đáng dùng lại — **ghi cả khi không có lỗi** |
| `verification_gap` | thiếu test nghiệm thu, bằng chứng hay phép kiểm |
| `core_change_request` | app cần đổi lõi |

**Không ghi:** sửa lỗi thuần (đi Failure Ledger); nếu lỗi bộc lộ lỗ hổng nền tảng hoặc mã trùng thì ghi cả hai và liên kết hai chiều (`failure_refs` ↔ mã CLL). Không ghi thao tác nhỏ, không tách một nhu cầu thành nhiều quan sát.

## 4. Phân loại CAP-1…CAP-8 (Q-CLL-3)

Mỗi ca một phân loại chính; thẻ phụ tuỳ chọn. Repo nguồn chỉ **đề xuất** (`classification_proposed`); repo này xác nhận hoặc sửa kèm lý do.

| Mã | Tên | Dấu hiệu | Đích mặc định | Đường Core First |
|---|---|---|---|---|
| CAP-1 | Năng lực đã có | lõi / tài sản có, app chưa dùng hoặc viết trùng | dùng lại, xoá bản trùng | — (không đổi lõi) |
| CAP-2 | Thiếu nền tảng | thiếu bất biến / enforcement ở vùng tin cậy | Core Admission (§6) → Technical Core hoặc Accounting Core | A (sau duyệt) |
| CAP-3 | Thiếu điểm mở rộng | nhu cầu phổ thông, điểm mở rộng không đủ | điểm mở rộng **tối thiểu**; nghiệp vụ ở ngoài lõi | A hoặc B |
| CAP-4 | Nghiệp vụ dùng chung | cùng nghĩa ở nhiều app, không cần kernel | module / gói nghiệp vụ dùng chung | C (dùng chung) |
| CAP-5 | Nghiệp vụ đặc thù | quy tắc ngành / pháp vực / khách | gói nghiệp vụ hoặc phần mở rộng của app | C |
| CAP-6 | Thiếu tri thức | đã có nhưng người / AI không biết dùng | tài liệu, skill, metadata sổ năng lực | — (sửa tài liệu, không đổi kernel) |
| CAP-7 | Cách làm đáng dùng lại | giải pháp đã thử, đáng lặp lại | pattern / template / playbook | C hoặc B |
| CAP-8 | Thiếu kiểm chứng | thiếu test, bằng chứng, phép kiểm | test / bộ kiểm / chủ trust | — |

Giữ tương thích A / B / C của [Core First](BIZCITY-CORE-FIRST-v1.md) §1:

- **A là đề xuất vào lõi, không phải phê duyệt.** Chỉ CAP-2 hoặc CAP-3 cần đổi lõi mới đi đường này, sau Core Admission.
- **B là ứng viên cần bằng chứng**; có thể thành A hoặc thành phần mở rộng dùng chung, không mặc định vào lõi.
- **C là nghiệp vụ ngoài lõi**, vẫn có thể thành tài sản dùng chung (CAP-4, CAP-5, CAP-7).
- CAP-1, CAP-6, CAP-8 có thể sửa tài liệu / test ở repo lõi mà không mở rộng kernel: phân biệt **thay đổi repo** với **thay đổi kernel**.

## 5. Vòng đời

Không có thang mức riêng (Q-CLL-3): thứ tự của `status` chính là mức trưởng thành. Mỗi bậc cần bằng chứng của bậc đó; **không có trạng thái cao hơn bằng chứng**.

| # | `status` | Đạt khi | Bằng chứng bắt buộc |
|---|---|---|---|
| 0 | `observed` | tín hiệu được ghi | quan sát + nguồn (repo; PR / commit có thể còn trống) |
| 1 | `triaged` | có ca, phân loại, chủ | ca + lý do phân loại; nguồn kiểm chứng được (PR hoặc commit) |
| 2 | `decided` | có quyết định và phương án đúng ranh giới | `decision` đủ trường (§6); ADR nếu đổi kernel / hợp đồng |
| 3 | `verified` | giải pháp được làm và kiểm theo phạm vi | test chạy thật, PR / commit; **SKIP / UNKNOWN không lên bậc này** |
| 4 | `published` | tài sản có phiên bản, hướng dẫn, tìm được | release / tag / mục sổ năng lực / skill, hoặc commit ổn định |
| 5 | `reused` | app / yêu cầu **độc lập khác** dùng thành công | app, phiên bản ghim, PR / test, phạm vi; app nguồn tự dùng lại không tính |
| 6 | `institutionalized` | kinh nghiệm thành nếp mặc định | khối AGENTS / mẫu / bộ kiểm / skill đã cập nhật + bằng chứng áp dụng |

Trạng thái đóng: `closed_no_action` (có lý do — vd giữ ở app, CAP-5), `merged` (trỏ ca giữ lại), `superseded` (trỏ ca thay thế). Ca bị từ chối hoặc giữ riêng tại app đóng được mà không cần bậc 5–6, và **không** tính là tài sản dùng lại.

Lịch sử chỉ thêm (như FL-09): mảng `history` ghi từng lần đổi trạng thái / quyết định (thời điểm, người, lý do, liên kết); không xoá, không sửa mục cũ. Mở lại khi có bằng chứng mới: thêm mục, không xoá lịch sử. `unknown` giữ nguyên; không ép kết luận.

**Ca có liên kết Failure Ledger:** CLL không chép nguyên nhân gốc; `failure_refs` trỏ ca FL. Trạng thái học của phần lỗi theo `learning_state` của FL; trạng thái của phần năng lực theo bảng trên. Hai trục độc lập, không suy trục này từ trục kia.

## 6. Core Admission — dùng lại LDT §3.1

**Ai xử lý (Q-CLL-7):** nhóm Lõi gom quan sát thành ca, phân loại và đề xuất quyết định theo nhịp rà PR đang có (không lập lịch họp riêng); ca CAP-2 / CAP-3 (đổi lõi hoặc điểm mở rộng) do **chủ dự án** duyệt. Agent không tự phân loại chính thức, không tự quyết (R-STD-CLL-3).

Không viết bộ câu thứ hai. Thay đổi kernel / API nền do nhu cầu app phát sinh phải có **ca CLL** + quyết định trả lời đủ **bảy câu** của [LDT §3.1](../canon/LEAN-DUAL-TRUST-CANON.md), kết luận theo LDT §6.4 (PASS · BLOCK · REVIEW · EXPERIMENTAL). Ngưỡng nhận theo quyết định LDT §16.2.1: *năng lực* mới cần ≥ 2 app; *bất biến / enforcement* trong vùng tin cậy được nhận khi có ADR trả lời đủ bảy câu, dù mới một app phát hiện. Hai app cùng cần là tín hiệu, **không** là điều kiện đủ.

`decision.state`: `pending` · `needs_evidence` · `approved` · `rejected` · `redirected`. `approved` chỉ cho phép một hướng giải quyết, **không** chứng minh đã làm; cần `reviewer`, `decided_at`, `reason`, `owner`, `target` (repo), `layer` (`kernel` · `extension_contract` · `shared_module` · `business_package` · `app` · `docs_skill` · `test`) và ADR khi đổi kernel / hợp đồng. Ca bị từ chối / chuyển chủ giữ lý do để agent sau không đề xuất lại vô ích.

**Cấm:** mở rộng kernel chỉ vì hai app chép mã; thêm nhánh nghiệp vụ vào lõi; fork lõi; vòng qua trust / quyền; sửa lõi trong repo app; lấy số thứ đưa vào lõi làm KPI.

Sửa nóng lỗi lõi / bảo mật đi cơ chế hotfix hiện hành, liên kết FL / sự cố, rà CLL / ADR hậu kiểm nếu đổi phạm vi năng lực. Không có lối vòng thường trực.

## 7. Luật

- **R-STD-CLL-1 (tra trước).** Trước khi viết thứ phổ thông: tra sổ năng lực, ca CLL, Failure Ledger và tài sản đang có (bậc 0–3 của [chuẩn tái sử dụng](../canon/CHUAN-TAI-SU-DUNG-NANG-LUC.md) §3); ghi đã tra gì vào mảnh biên nhận (`searched`).
- **R-STD-CLL-2 (ghi khi có tín hiệu).** Gặp tín hiệu §3 thì ghi quan sát, kể cả khi việc thành công. Không ghi cho thao tác nhỏ; không giả bằng chứng.
- **R-STD-CLL-3 (đề xuất ≠ duyệt).** Repo nguồn và agent chỉ đề xuất phân loại / đường đi; không tự nâng đề xuất thành `approved`, không tự cấp mã ca.
- **R-STD-CLL-4 (không sửa lõi khi chưa nhận).** PR lõi do nhu cầu app phải trỏ ca có `decision.state = approved` (+ ADR khi đổi kernel / hợp đồng); PR app trỏ quan sát / ca.
- **R-STD-CLL-5 (bằng chứng theo bậc).** Trạng thái không cao hơn bằng chứng (§5); SKIP / UNKNOWN không là PASS; `potential_apps` không bao giờ tính như `confirmed_apps`; nhiều commit / lần thử của cùng một yêu cầu là một nhu cầu.
- **R-STD-CLL-6 (lịch sử chỉ thêm).** Không xoá ca hay lịch sử quyết định; gộp / thay thế có liên kết; mở lại bằng mục mới.
- **R-STD-CLL-7 (riêng tư).** Không đưa dữ liệu khách, bí mật, PII, mã nguồn riêng tư vào bản ghi công khai (FL-10); repo riêng tư chỉ công bố metadata được phép.
- **R-STD-CLL-8 (dọn bản trùng).** Đã dùng tài sản chung thì xoá bản riêng / `core-candidate`; ghi vào `cleanup` của mảnh biên nhận.
- **R-STD-CLL-9 (không hệ mới).** Không thêm dịch vụ, bảng, gói, phụ thuộc hay registry chạy nền cho CLL; công cụ đọc tệp, không gọi mạng mặc định.

## 8. Kiểm

```text
node tools/capability-check.mjs --self-test                                  # vector + 20 đột biến + 9 ca cổng + fixture (trong npm test)
node tools/capability-check.mjs --repo <thư mục> [--platform <dir>]           # SC-CLL-1…3 trên bản ghi của một repo
node tools/capability-check.mjs --repo <thư mục> --strict --base <sha> --head <sha>   # + SC-CLL-4
node tools/capability-check.mjs --collect --repos <a,b,…> --report [--out <tệp.md>] [--json]
```

Đọc tệp, không gọi mạng, không chạy mã của repo. Ca lấy từ `docs/learning/cases/` của bizcity-platform (mặc định repo chứa công cụ). **Phạm vi** (§1) nhận tự động: `platform` (repo này), `core` (có `packages/platform` tên `@bizcity/platform`; id cũ `open-core` quy về `open-silk`), `app` (ghim `@bizcity/*` từ `github.com/hoanganh8389/open-silk/releases/download/` trong `package.json` gốc, `apps/*`, `modules/*`, `packages/*` hoặc `opensilk.lock.json`), còn lại `out` ⇒ KHÔNG ÁP DỤNG (gọi theo tên remote git để không trùng repo thật). Thư mục không có ⇒ KHÔNG ĐẠT, không bao giờ "ngoài phạm vi".

| Mã | Kiểm | Có từ |
|---|---|---|
| SC-CLL-1 | tệp đúng schema; tên tệp ↔ `id` ↔ repo (`<repo>:obs-NNNN` ở `obs-NNNN.json`, `source.repo` = repo); ca chỉ ở bizcity-platform; tệp sai khuôn tên trong `docs/learning/`; mảnh `capability_learning` trong `docs/receipts/*.json` đúng schema | 0.3 (vector), 0.4 (repo thật) |
| SC-CLL-2 | id duy nhất; quan sát ↔ ca hai chiều; ca trỏ quan sát có thật; `merged_into` / `superseded_by` có thật, không trỏ chính nó, không vòng; alias không trùng khoá chính, không hai ca cùng alias, không là khoá chính của ca đang mở khác; biên nhận trỏ bản ghi có thật. Repo nguồn không có trong lượt chạy ⇒ cảnh báo "không kiểm được", **không** ngầm ĐẠT | 0.4 |
| SC-CLL-3 | `verified`+ cần ít nhất một bằng chứng `pass` (skip / unknown / fail không đủ); `reused`+ cần lần dùng lại của app **khác** app nguồn, lần dùng lại có bằng chứng thì phải có `pass`; `confirmed_apps` phải có quan sát của app đó; lịch sử bắt đầu từ `null`, theo thời gian, nối liền, mục cuối = trạng thái hiện tại | 0.4 |
| SC-CLL-4 | `--strict` với SHA base / head do CI cấp: diff chạm lõi (`core`: `packages/`; `app`: `…/core-candidate/`) phải có mảnh `capability_learning` hợp lệ trong biên nhận đổi cùng PR; mảnh `core_change = yes` + đường A phải trỏ ca `approved`. Thiếu base / head, git không đọc được diff, không có ca để đối chiếu ⇒ KHÔNG ĐẠT (BLOCKED) — không suy ra từ mô tả PR | 0.4 |
| SC-CLL-MAP <!-- [2026-12-11 09:46 PM Johnny Chu - Chu Hoàng Anh] BAS-04 — SC-CLL-MAP độ đủ docs/CAPABILITY-MAP.md (advisory) --> | **advisory, chỉ cảnh báo** (PHASE-006 Q-BAS-5): repo app dùng Business App Starter (có `docs/BUSINESS-SPEC.md` hoặc `docs/CAPABILITY-MAP.md`; chạy cả khi CLL coi là `out`, không áp cho `platform` / `core`) — map có đủ cột; mỗi hàng có năng lực, quyết định REUSE / ADAPT / A / B / C (không "chưa quyết"), câu tra + bản ghim + chỉ mục OK / INDEX_STALE / NOT_FOUND (trừ hàng C), `NOT_APPLICABLE` có lý do; `BLOCKED` / `UNKNOWN` bị nhắc là chưa xong; hàng ví dụ `<vd:` của mẫu bị nhắc. Chỉ kiểm hình thức, **không** chứng minh dùng lại đúng nghĩa | 0.4 (BAS-04) |

Báo cáo `--collect`: độ phủ từng repo (HEAD, có trùng `origin/main` không, repo thiếu = `missing`, ngoài phạm vi = `out_of_scope`), gom quan sát theo `capability_key` + alias, ca theo trạng thái / phân loại, quan sát chờ phân loại, ba chỉ số có tử / mẫu (mẫu số 0 ⇒ `not_measured`). Phần ổn định có mã băm sha256; thời điểm chạy để riêng — cùng đầu vào, đảo thứ tự repo vẫn cùng mã băm.

**Nấc hiện tại: (1) — chỉ báo cáo.** `--strict` chưa bật trong CI của repo nào: thử trên 5 commit gần nhất của open-silk `main`, SC-CLL-4 chặn ngay (12 tệp `packages/` đổi, chưa có biên nhận) — đúng luật nhưng repo chưa có biên nhận work item. Lên nấc (2) khi repo đó đã ghi biên nhận (CLL-06) và CI đọc được (Actions đang khoá billing).

Triển khai theo nấc: (1) chỉ báo cáo với repo cũ, ghi nợ qua `no-chuan.mjs`, không dựng bản ghi giả cho quá khứ; (2) chặn bản ghi mới sai và PR đổi lõi thiếu ca; (3) chặn nợ trùng lặp mới đã xác nhận; (4) chỉ siết toàn hệ sau khi repo thử đã tích hợp. Không chặn chạy sản xuất vì một báo cáo học thiếu dữ liệu. Không dùng LLM làm cổng cứng; heuristic dò mã trùng chỉ sinh ứng viên.

## 9. Chỉ số

Dùng danh mục [`opensilk-agent-adoption.json`](metrics/opensilk-agent-adoption.json); chỉ số mới vào danh mục cần ADR (`bizcity_adoption_scoreboard@1`). Thiếu mẫu số ⇒ `not_measured`.

| Ý của CLL | Chỉ số đang có | Ghi chú |
|---|---|---|
| Mã trùng lõi | PE08 (cổng, đếm) | |
| Dùng lại liên app | BR04, FW04 | chỉ tính `reused` có bằng chứng |
| Tỉ lệ chuyển thành tài sản | FW01 | báo cohort CLL tách khỏi cohort FL |
| Thời gian tới dùng lại | FW02 | trung vị từ quan sát đầu tới `reused` |
| Lặp lại vấn đề đã biết | FW03 (lỗi) | phần năng lực: đề xuất mới |
| Độ phủ tra trước khi viết | gần ZF01 | đề xuất mới |
| Mở rộng không đổi lõi | LDT-K08 (đề xuất) | |
| Dấu chân lõi | LDT-K09, K10 (đề xuất) | |
| Tỉ lệ đổi lõi, dọn bản trùng | **chưa có** | chờ ADR |

Không lấy số bản ghi CLL, số PR vào lõi hay số dòng mã làm thước đo giá trị chính.

## 10. Quyết định đã chốt (2026-12-06)

| Mã | Câu hỏi | Quyết định |
|---|---|---|
| Q-CLL-5 | Mảnh biên nhận bắt buộc với PR nào? | PR chọn A / B / C ở ô "Lõi hay app?" hoặc chạm thư mục lõi; PR khác không cần (§2) |
| Q-CLL-6 | Repo PHP / WordPress có thuộc CLL không? | **Không.** Chỉ repo dùng lõi open-silk (§1) |
| Q-CLL-7 | Ai xử lý ca, nhịp rà? | nhóm Lõi theo nhịp rà PR hiện có; chủ dự án duyệt CAP-2 / CAP-3 (§6) |

| Q-CLL-8 | Văn bản chuẩn | **Chấp nhận, 1.0.0** (chủ duyệt 2026-12-06) <!-- [2026-12-06 10:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01c --> |
| Q-CLL-9 | Bằng chứng khi CI không chạy | Nhận kết quả chạy máy có nhãn `LOCAL` (lệnh, Node, hệ điều hành, SHA) cho tới khi Actions mở lại; không ghi "CI ĐẠT" khi CI không chạy <!-- [2026-12-06 10:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01c --> |

Không còn câu hỏi mở ở bản này.

## 11. Đổi chuẩn

Như mọi chuẩn ở đây (bản đồ §7, R-PLAT-7): PR sửa tệp này + `standards.json` + bản đồ + CHANGELOG; `node tools/standard-check.mjs` ĐẠT. Bản 0.x còn đổi được tên trường; bản 1.0.0 cần chủ duyệt và có bộ kiểm chạy được. **Từ 1.0.0** (2026-12-06): trong `@1` chỉ thêm trường tuỳ chọn / giá trị enum mới (MINOR); đổi tên, bỏ trường, đổi nghĩa trạng thái ⇒ `@2` kèm ADR. <!-- [2026-12-06 10:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01c -->
