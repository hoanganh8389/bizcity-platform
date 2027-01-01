# `bizcity_code_quality@1` — Chất lượng mã và bánh cóc nợ kỹ thuật (Lean Code)

<!-- [2026-12-10 08:06 PM Johnny Chu - Chu Hoàng Anh] LCQ-01 — chuẩn mới 0.1.0-draft, trụ cột T7 cạnh TESTING và VERIFICATION-RUN. Chủ giao đặc tả BIZCITY-PROPOSAL-LCQ-001 (2026-12-10) và duyệt Q-LCQ-1…4 theo báo cáo kiểm kê PHASE-005 · 20. Dùng lại công cụ có sẵn qua adapter, mô hình sổ nợ *.no.json, bizcity_verification_run@1, Failure Ledger; không analyzer, sổ hay thang điểm thứ hai. -->

<!-- [2026-12-10 08:47 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 — 0.2.0-draft: schema máy đọc + vector (29 ca, 8 đột biến), bộ so nợ tools/code-quality-check.mjs (SC-LCQ-1, SC-LCQ-2) chạy được; ADR-0002 (analyzer chỉ dev / CI, đề xuất). §4 ghi khuôn đã chốt; §5a cách ghép nợ đã dời. -->

<!-- [2026-12-10 09:17 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 — 0.3.0-draft: §10 thư viện năng lực sống (đặc tả Code Asset Ledger v2 của chủ, 2026-12-10) — luật cho người đóng góp R-STD-LCQ-11…16, bảng 16 vai trò (nháp, Q-LCL-6), trạng thái nguồn gốc trường; khối "Thư viện trước" trong templates/loi-truoc + tools/agents-block.mjs. Lưu trữ / xuất bản / tên miền chờ Q-LCL (PHASE-005 · 30). -->
<!-- [2026-12-10 10:19 PM Johnny Chu - Chu Hoàng Anh] LCQ-02b — 0.4.0-draft: §5a chế độ chỉ tệp đổi (scope trong báo cáo, "skipped" cho jscpd / depcruise, cổng so phần sổ nợ của tệp đổi); vector 35 ca, 10 đột biến; thử thật open-ketoan: 0,9 s không đổi, 7,6 s một tệp mới (quét đủ 4 phút 49 giây). -->
<!-- [2026-12-10 10:51 PM Johnny Chu - Chu Hoàng Anh] LCQ-05 — 0.5.0-draft: §5b sổ tập trung (chủ chốt 2026-12-10: lưu tập trung ở bizcity-platform để xây thư viện chung) — mỗi lượt quét đủ = một bizcity_verification_run@1 ở ledger/code-quality/<repo>/, bảng điểm sinh lại được (SC-LCQ-3). -->

> **Phiên bản:** 0.7.0-draft · 2027-01-01 · **Trạng thái:** Nháp — bộ so nợ chạy được (SC-LCQ-1, SC-LCQ-2), có chế độ tệp đổi, có sổ tập trung (SC-LCQ-3), ghim lại khi nới phạm vi đo (SC-LCQ-4, §4b); §10 là luật cho người và agent, chưa có máy kiểm; chưa repo nào áp dụng · **Trụ cột:** T7
> **Đứng dưới:** [Lean Dual Trust](../canon/LEAN-DUAL-TRUST-CANON.md) (LDT-01, LDT-02, LDT-07) · **Đứng cạnh:** [TESTING](BIZCITY-TESTING-v1.md) · [VERIFICATION-RUN](BIZCITY-VERIFICATION-RUN-v1.md) (Evidence Ledger) · [Failure Ledger](../canon/FAILURE-LEDGER-CANON.md)
> **Phase:** [PHASE-005](../phases/PHASE-005-LEAN-CODE/README.md) · **Máy đọc:** [`schema/code-quality/code-quality.schema.json`](../../schema/code-quality/code-quality.schema.json) + [vector](../../schema/code-quality/vectors/code-quality.vectors.json) · **Kiểm:** `node tools/code-quality-check.mjs` (`--self-test` · `scan` · `check` · `debt --init | --shrink`) · **Phụ thuộc analyzer:** [ADR-0002](../adr/ADR-0002-cong-cu-phan-tich-ma-chi-dev-ci.md) (chấp nhận 2026-12-10)

## 0. Một câu

**Mã mới đạt chuẩn; mã được sửa không làm nợ tăng; mọi tuyên bố tối ưu có số đo trước / sau.** Mục đích là giảm chi phí và rủi ro thật — LOC thấp, ít class, nhiều test hay điểm lint cao **không** phải bằng chứng tối ưu.

## 1. Phạm vi

| Là | Không là |
|---|---|
| luật, khuôn báo cáo, sổ nợ, ngoại lệ, phép so base / head cho mã nguồn | analyzer tự viết; runtime; dịch vụ; sổ bằng chứng hay sổ lỗi thứ hai |
| áp cho mã production của repo Bizcity Open (TS / JS trước; ngôn ngữ khác qua adapter) | thay thế Trust Engine, conformance, bảo mật, kiểm kế toán |
| chạy ở dev / CI | phụ thuộc của bản cài sản phẩm |

Nguyên tắc nền: KISS, DRY, YAGNI; SOLID khi hợp ngữ cảnh; Zero Core Duplication (LDT-01); trừu tượng tối thiểu; một trách nhiệm mạch lạc cho mỗi symbol; gắn kết cao, phụ thuộc thấp, không vòng; refactor giữ nguyên hành vi; tối ưu dựa trên bằng chứng.

## 2. Luật

| Mã | Luật |
|---|---|
| R-STD-LCQ-1 | Mã **mới** đạt chuẩn đang hiệu lực của repo (chính sách đã ghim). |
| R-STD-LCQ-2 | Mã **được sửa** không làm nợ tăng: phát hiện mới ⇒ không đạt; phát hiện cũ tăng mức hoặc tăng số lần ⇒ không đạt; giảm chỗ này **không** bù tăng chỗ khác. |
| R-STD-LCQ-3 | Sửa symbol đang có nợ ⇒ trả nợ liên quan trong cùng phạm vi nếu an toàn; không thì ghi kế hoạch (lý do, người nhận, hạn). Không mở refactor lớn trong PR sửa nóng. |
| R-STD-LCQ-4 | Agent không được tạo nợ chỉ vì thêm tính năng; không tự duyệt nợ, không tự sửa sổ nợ / ngưỡng / ngoại lệ. |
| R-STD-LCQ-5 | Ngoại lệ chỉ cho một phát hiện cụ thể, có lý do, người nhận, người duyệt độc lập, hạn (mặc định ≤ 30 ngày). Hết hạn ⇒ không đạt. **Không** ngoại lệ cho bất biến tài chính, bảo mật, cách ly tenant, mất dữ liệu, đi vòng cửa ghi sổ, bằng chứng giả. |
| R-STD-LCQ-6 | Mỗi lượt quét / tối ưu ghi một `bizcity_verification_run@1` (cả khi không đạt); bài học lặp lại ⇒ Failure Ledger kèm test hồi quy hoặc luật tĩnh. |
| R-STD-LCQ-7 | **Chống làm đẹp số:** không thu hẹp phạm vi quét, bỏ test, nâng ngưỡng, hạ mức luật, thêm chú thích tắt luật, tách hàm / tệp vô nghĩa, đổi tên hay cập nhật sổ nợ chỉ để qua cổng. Dời mã sang repo khác không phải xoá mã. |
| R-STD-LCQ-8 | **Fail-closed:** thiếu công cụ, quá giờ, quét thiếu, bằng chứng cũ ⇒ `BLOCKED` / `SKIPPED` / `STALE`, không bao giờ `PASS`. Phép kiểm bắt buộc ở CI là nguồn chính; hook ở máy dev chỉ hỗ trợ. |
| R-STD-LCQ-9 | Analyzer chỉ ở dev / CI, ghim phiên bản; không thêm phụ thuộc lúc chạy chỉ để phân tích mã. |
| R-STD-LCQ-10 | Trùng token / AST chỉ là **ứng viên**. Không gộp logic giống cú pháp mà khác chính sách nghiệp vụ, tenant, giao dịch, quyền, làm tròn, thuế, thời điểm hiệu lực (vd FIFO và bình quân). Không tự xoá export của lối vào động (plugin, registry, `defineAction`) nếu thiếu bằng chứng. |

## 3. Dùng lại cái đã có

| Việc | Dùng | Không làm |
|---|---|---|
| đo | ESLint + typescript-eslint, eslint-plugin-sonarjs (LGPL-3.0, chỉ dev — Q-LCQ-1), jscpd, dependency-cruiser, Knip — qua adapter | analyzer / AST framework tự viết |
| sổ nợ | mô hình `tools/*.no.json` của open-silk: khớp `key#dấu vân`, chỉ được giảm | sổ nợ trong CSDL, dịch vụ |
| bằng chứng | `bizcity_verification_run@1` | sổ bằng chứng riêng; ghi kết quả lint vào sổ cái nghiệp vụ |
| bài học | Failure Ledger | sổ lỗi riêng |
| điểm Trust | thêm phép kiểm vào `trust-rubric.json` (open-silk) | đổi trọng số trụ cột; thang điểm cạnh tranh |

## 4. Báo cáo, dấu vân, sổ nợ

Khuôn máy đọc: `$defs` `policy` (`bizcity.code-quality.json` ở gốc repo app), `report`, `debt`, `exceptions` trong [schema](../../schema/code-quality/code-quality.schema.json). Đường dẫn trong mọi tệp là đường tương đối của repo; đường máy bị khuôn chặn.

- **Báo cáo** một lượt: repo, `base_sha`, `head_sha`, phiên bản + băm chính sách, phiên bản công cụ, băm phạm vi, chỉ số (tử / mẫu), phát hiện, ngoại lệ, delta (`new` / `worsened` / `retired`), kết luận cổng, `evidence_refs`. Không chứa mã nguồn, bí mật, dữ liệu khách, đường dẫn máy.
- **Dấu vân** từ mã luật, module logic, symbol chuẩn hoá, mốc AST chuẩn hoá, khoá lần xuất hiện, phiên bản dấu vân — **không** dùng số dòng. Đổi tên / dời tệp phải ánh xạ được; không chắc ⇒ `unresolved`, không coi là đã trả nợ.
- **Sổ nợ ban đầu** quét trên SHA được duyệt, tách production / test / sinh / vendored / migration đã áp / tài liệu / công cụ; thứ không phân tích được ghi rõ, không coi là 0. Sổ nợ ban đầu cần PR có người duyệt; CI không tự ghi sổ.
- Đổi phiên bản công cụ / luật ⇒ chạy song song cũ và mới, có bảng ánh xạ, PR đổi sổ được duyệt.

### 4a. Ghép nợ đã dời (hiện thực)

Phát hiện có dấu vân lạ được ghép 1–1 với mục nợ cũ đã biến mất, cùng mã luật: trước theo **cùng mốc** (dời tệp), sau theo **cùng tệp** (đổi tên / sửa dòng khai báo). Đã ghép ⇒ mang nợ theo (`moved`), không tính nợ mới cũng không tính đã trả; số đo vẫn so với mục cũ (tăng ⇒ R-STD-LCQ-2). Không ghép được ⇒ nợ mới. `debt --shrink` cập nhật dấu vân mới cho mục đã ghép, bỏ mục đã trả, hạ số đo đã giảm; không bao giờ thêm mục.

Đã chạy thật trên một bản xuất open-ketoan (2026-12-10): chèn 5 dòng đầu một tệp đang nợ ⇒ 0 mới; dời một tệp đang nợ ⇒ 3 mục `moved`, 0 `retired`; thêm một hàm phức tạp ⇒ 2 mới, KHÔNG ĐẠT.

### 4b. Ghim lại khi chỉ nới phạm vi đo <!-- [2027-01-01 02:07 AM Johnny Chu - Chu Hoàng Anh] LCQ-REPIN -->

Đổi chính sách làm `policy_hash` lệch sổ ⇒ cổng BỊ CHẶN (R-STD-LCQ-7). Khi thay đổi chỉ làm **đo thêm** và hiện không sinh phát hiện nào, dùng `debt --repin --base-policy <chính sách cũ>` thay vì lập lại sổ (lập lại sẽ nhận luôn nợ mới). Công cụ tự quét cả hai chính sách trên cùng cây mã và chỉ ghi khi đủ cả ba điều:

1. Sổ đang ghim đúng chính sách cũ đưa vào.
2. Chỉ có thể khác ở: thêm `paths`, bớt `exclude`, thêm `analyzers.jscpd.formats`, `policy_version`, `$comment`. Ngưỡng, luật, công cụ, đường sổ giữ nguyên.
3. Hai lượt quét đủ cho **đúng cùng** tập phát hiện (dấu vân và số đo).

Kết quả giữ nguyên từng mục nợ và `sha`, chỉ đổi `policy_hash` / `scope_hash`; vẫn cần PR có người duyệt. Phạm vi mới sinh phát hiện ⇒ lệnh từ chối: trả nợ trước, hoặc đổi sổ theo §4. Phép kiểm: SC-LCQ-4 trong `--self-test`.

## 5. Phạm vi so trong một PR

Quét base và head cùng chính sách / công cụ / phạm vi; xác định symbol đổi và ảnh hưởng bắc cầu khi cần (trùng xuyên tệp, phụ thuộc). Phát hiện biến mất chỉ tính trả nợ khi chứng minh không do đổi tên, loại trừ, tắt luật hay lỗi máy quét.

### 5a. Chế độ chỉ tệp đổi (cho hook trước khi đẩy)

`scan|check --changed <base>` chỉ quét ESLint trên tệp đổi so với `<base>` (kể cả bản chưa commit và tệp mới), lọc theo `paths` / `exclude` của chính sách. Đổi tên được tính cả đường cũ lẫn mới để ghép nợ đã dời. Báo cáo mang `scope: { mode: "changed", base, files }`; jscpd và dependency-cruiser cần cả kho nên ghi `status: "skipped"`.

- Cổng chỉ so **phần sổ nợ của các tệp trong `files`** với **công cụ `ok`**: nợ ở tệp khác không bị tính "đã trả"; nợ mới / tăng trong tệp đổi vẫn KHÔNG ĐẠT.
- `skipped` ngoài chế độ này, hay phát hiện nằm ngoài `files` = BỊ CHẶN (R-STD-LCQ-8).
- Báo cáo chỉ tệp đổi **không** được dùng để lập hay thu nhỏ sổ nợ.
<!-- [2027-01-01 10:45 AM Johnny Chu - Chu Hoàng Anh] LCQ-CROSS -->
- **`--cross-file`** (mặc định tắt): jscpd và dependency-cruiser vẫn quét cả kho, báo cáo chỉ giữ phát hiện **dính tới** tệp đổi. Một đoạn trùng dính cả hai tệp, một cạnh vòng dính cả tệp đi lẫn tệp đến; cổng so sổ nợ theo cùng cách đó. Dùng cho cổng PR muốn chặn đoạn trùng / vòng import mới; chậm hơn (phải quét cả kho). Vector: SC-LCQ-5.
- ĐẠT ở chế độ này **không thay** quét đủ: trùng lặp xuyên tệp, vòng phụ thuộc và nợ bắc cầu chỉ thấy ở quét đủ (CI / theo lịch), là nguồn chính.

### 5b. Sổ tập trung (bizcity-platform `ledger/code-quality/`)

Mỗi **lượt quét đủ** của một repo được ghi một bản [`bizcity_verification_run@1`](BIZCITY-VERIFICATION-RUN-v1.md) (`kind: checker`, `runner: bizcity-platform/code-quality-check`) ở `ledger/code-quality/<repo>/<run_id>.json` bằng `code-quality-check record --repo <dir> --report <r.json>`, rồi mở PR vào bizcity-platform. [Bảng điểm](../../ledger/code-quality/BANG-DIEM.md) sinh từ mọi bản ghi (`board`); `npm test` chạy `board --check` (SC-LCQ-3).

- **Không khuôn thứ hai:** bản ghi theo đúng khuôn `bizcity_verification_run@1` và qua `verification-run-check`. Số đo là `metrics` tổng hợp: `lcq.findings`, `lcq.debt.known`, `lcq.new`, `lcq.worsened`, `lcq.moved`, `lcq.retired`, `lcq.excepted`, `lcq.rule.<luật>`.
- **Không chép từng phát hiện:** chi tiết ở sổ nợ của repo; sổ tập trung chỉ giữ tổng hợp + commit + băm chính sách / lockfile.
- **Ghi mọi kết quả** (R-VR-1): `FAIL` / `BLOCKED` cũng ghi, có `reason.code` (`LCQ_NEW_DEBT`, `LCQ_BLOCKED`). Lượt đã chốt bất biến (R-VR-5): ghi trùng `run_id` bị từ chối.
- **Lượt chỉ tệp đổi (§5a) không vào sổ tập trung.** So hai lượt chỉ hợp lệ khi cùng chính sách (`environment.profile` = `policy_version`).

## 6. Trạng thái và điểm

Trạng thái: `PASS`, `FAIL`, `BLOCKED`, `SKIPPED`, `STALE`, `NOT_APPLICABLE` (có lý do, có người duyệt), `NOT_MEASURED`. Chỉ `PASS` có bằng chứng đúng commit mới được chấm. Kết luận cổng **tách khỏi** điểm: cổng cứng không đạt thì repo không `VERIFIED` dù điểm cao. Điểm tham khảo = trọng số chỉ số PASS / trọng số chỉ số áp dụng (kể cả chưa đo, cũ trong mẫu số); chưa duyệt trọng số ⇒ chỉ báo số đếm. Đổi phạm vi / chính sách ⇒ đánh dấu đứt chuỗi, không so xu hướng.

## 7. Chỉ số — ánh xạ vào danh mục đang có

Mã `LCQ-Kxx` của đặc tả là nhãn nháp. Có mã trong [danh mục](metrics/opensilk-agent-adoption.json) thì dùng mã đó; "đề xuất mới" chỉ vào danh mục sau ADR (như LDT §16).

| Nhãn | Chỉ số | Ánh xạ | Chế độ pilot (Q-LCQ-4) |
|---|---|---|---|
| LCQ-K01 | phát hiện mới chưa duyệt | đề xuất mới | **chặn** |
| LCQ-K02 | phát hiện cũ tăng mức / số lần | đề xuất mới | **chặn** |
| LCQ-K03 | trùng lõi đã xác nhận | **PE08** | theo PE08 |
| LCQ-K04 | phụ thuộc vòng / vượt ranh giới mới | đề xuất mới | **chặn** (vòng mới) |
| LCQ-K05 · K06 | cyclomatic ≤ 10 · cognitive ≤ 15 mỗi hàm | đề xuất mới | báo |
| LCQ-K07 · K08 | hàm ≤ 50 dòng / lồng ≤ 3 / ≤ 4 tham số · class ≤ 300 dòng / ≤ 15 method | đề xuất mới | báo — không cắt vụn |
| LCQ-K09 | trùng token ≤ 3 % (dòng production có clone / dòng production quét được) | đề xuất mới | báo |
| LCQ-K10 | mã / export / phụ thuộc không dùng đã xác nhận | đề xuất mới (gần LDT-K02) | báo |
| LCQ-K11 · K12 | độ phủ nhánh ≥ 90 % · mutation ≥ 85 % trên đường trọng yếu | đề xuất mới | chưa đo |
| LCQ-K13 | đổi API công khai không duyệt | open-silk Trust `T01.public-api` (gần **TR06**) | theo Trust |
| LCQ-K14 | lệch số liệu tài chính / dữ liệu sau refactor | **TR01** | theo TR01 |
| LCQ-K15 | chậm đi ngoài ngân sách ở đường nóng | đề xuất mới | chưa đo |
| LCQ-K16 | ngoại lệ hết hạn / bằng chứng giả | đề xuất mới | **chặn** khi có ngoại lệ |
| LCQ-K17 | độ phủ phân tích / bằng chứng bắt buộc | **TR09** | theo TR09 |
| LCQ-K18 | nợ đã trả, điểm nóng giảm | đề xuất mới | xu hướng |
| LCQ-K19 | dương tính giả, chi phí analyzer | đề xuất mới | đo trước |
| — | lỗi đã học thành tài sản kiểm / không tái diễn | **FW01** / **FW03** | theo Failure Ledger |

## 8. Nấc áp dụng

1. **advisory** — chạy, báo, không chặn (trừ các dòng "chặn" ở §7 trong pilot).
2. **calibrated** — có fixture tốt / xấu, sổ nợ ban đầu đã duyệt, tỷ lệ dương tính giả đã đo.
3. **enforced** — phép kiểm bắt buộc ở CI, fail-closed; ngưỡng tuyệt đối áp cho mã mới.

Bảng điểm công khai ghi rõ nấc; ở nấc 1 không được ghi "tuân thủ".

## 9. Chưa làm

- So base / head theo **symbol được chạm** để thi hành R-STD-LCQ-3 (LCQ-AT04) — hiện bộ so dùng sổ nợ ban đầu, chưa đọc diff.
- Đổi phiên bản analyzer / luật có bảng ánh xạ dấu vân (LCQ-AT18), Knip (LCQ-K10), độ phủ, mutation.
- §10: bộ trích symbol (ADR-0003, TypeScript Compiler API + TypeDoc) + mã định danh bền + biên nhận thay đổi / ghi công máy đọc (lát V2-1, V2-2); dữ liệu tĩnh cho `bizcity.vn/developers/` theo allowlist (V2-5, V2-6).
- Skill + EVAL (LCQ-03), sổ nợ pilot (LCQ-04), gắn Trust + `verification_run` (LCQ-05) — xem [PHASE-005 §2](../phases/PHASE-005-LEAN-CODE/README.md).

Chuẩn ở `-draft` cho tới khi chủ duyệt văn bản.

## 10. Thư viện năng lực sống (Bizcity Open Library) — mỗi PR làm thư viện giàu thêm

<!-- [2026-12-10 11:04 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 — chủ chốt Q-LCL-1…8 (PHASE-005 · 30 §3): tên Bizcity Open Library; công khai ở bizcity.vn/developers/ (WordPress, không subdomain) theo allowlist; bảng 16 vai trò duyệt; advisory trước, enforced sau pilot. -->

Nguồn: đặc tả Code Asset Ledger v2 của chủ (2026-12-10), nhận từng phần ở [PHASE-005 · 30](../phases/PHASE-005-LEAN-CODE/30-THU-VIEN-NANG-LUC-SONG.md). Một nền tri thức, ba tầng: **L1** kiểm kê kỹ thuật (mọi symbol trong phạm vi, sinh tự động) · **L2** tài nguyên cho dev (API được hỗ trợ, có phiên bản) · **L3** tài nguyên nghiệp vụ (bài toán, chính sách, quy trình). Nguồn là mã + TSDoc + tệp ngữ nghĩa có chủ + Git / PR; mọi danh mục, trang, chỉ mục là bản chiếu sinh lại được — không CSDL, dịch vụ hay registry chạy mới.

| Mã | Luật |
|---|---|
| R-STD-LCQ-11 | **Thư viện trước:** trước khi tạo / sửa symbol dùng lại được, tra năng lực và hợp đồng theo phiên bản lõi đang ghim; ghi câu tra, kết quả, quyết định (dùng lại / mở rộng / mới theo Core First A · B · C) trong PR. Không thấy thì ghi phạm vi đã tra, không kết luận "lõi chưa có". |
| R-STD-LCQ-12 | **Mã và tri thức cùng một PR:** symbol mới / đổi hợp đồng có mô tả trách nhiệm, vai trò, đầu vào / đầu ra / lỗi / tác động; đổi hành vi có lý do và mức tương thích (additive · compatible · breaking · behavioral-risk · docs-only · unknown). Phần máy trích được thì không viết tay. |
| R-STD-LCQ-13 | **Giữ lịch sử:** đổi tên / dời / gộp / tách ⇒ ánh xạ cũ → mới; nợ, ghi công, lịch sử đi theo (cùng nguyên tắc §4a). Ánh xạ không chắc ⇒ `unresolved`, không tính đã xoá / đã trả. Quét lỗi không làm "biến mất" tài sản. |
| R-STD-LCQ-14 | **Ghi công theo bằng chứng:** vai trò người tạo · người cải tiến · người góp nghiệp vụ · tài liệu · test / kiểm chứng · người duyệt · người giữ hiện tại là các vai khác nhau, mỗi vai có nguồn (PR, commit theo symbol, review, đặc tả được chấp nhận). Không suy từ `git blame` hay người merge; nguồn gốc chưa rõ ghi `unknown`. Không công bố email / tên không công khai. Ghi công không thay giấy phép / DCO. |
| R-STD-LCQ-15 | **Không ghi agent / model** vào commit, PR, dấu R-SIG, hồ sơ người đóng góp (R-NO-AI-ATTRIBUTION); agent không tự duyệt ghi công, nợ, ngoại lệ hay thay đổi phá hợp đồng. |
| R-STD-LCQ-16 | **Chưa biết thì nói chưa biết:** mỗi trường mang nguồn gốc `extracted` (máy trích) · `declared` (có chủ khai) · `inferred` (heuristic / AI, chưa xác nhận) · `verified` (test / duyệt có nguồn); `UNKNOWN` / `NOT_APPLICABLE` có lý do. Không phiên bản, tác giả, test, "API công khai" hay bất biến bịa. |

### 10.1. Vai trò chính của một symbol (chủ duyệt 2026-12-10 — Q-LCL-6; mô tả, chưa làm cổng)

Mỗi tài sản có một `kind` (function, method, class, interface, type, enum, constant, schema, action, event, port, hook, component, extension point), một `primary_role` và `secondary_roles` nếu cần. Vai trò nói **mục đích**, không suy từ tên tệp hay nơi import. Các chiều khác (lớp, miền, quyền ghi, mức công khai, độ ổn định, phạm vi dùng lại, tác động, mức trọng yếu) ghi riêng; ánh xạ với lớp / manifest đang có trước khi thành cổng.

| Mã | Vai trò | Ví dụ | Chỗ thường gặp |
|---|---|---|---|
| FND | Nền tảng: thời gian, định danh, định dạng, số học chính xác, phân tích trung tính | sinh định danh, chuẩn hoá chuỗi | open-silk nếu thật sự dùng chung |
| CTR | Hợp đồng / schema / kiểu | schema đầu vào / ra, kiểu sự kiện | repo chủ hợp đồng |
| GRD | Kiểm / bất biến: xác thực, quyền, tenant | kiểm scope, kiểm bước UIF | lõi nếu chung; app nếu chính sách miền |
| RNT | Chạy / điều phối: khởi động, dispatch, vòng đời module, ranh giới giao dịch | UAR, bộ điều phối action | open-silk |
| DAT | Truy xuất / lưu trữ | đọc chứng từ, ghi tồn | repo chủ dữ liệu |
| DOC | Chứng từ / workflow / vòng đời | đánh số, chuyển trạng thái | cơ chế ở lõi; chính sách ở app |
| DOM | Thao tác nghiệp vụ | điều chuyển, nhập mua, thanh lý | app / module |
| POL | Chính sách / quy tắc / phép tính | FIFO, VAT, giá, khuyến mại | chủ miền; không kéo kế toán vào lõi |
| FIN | Ghi sổ / bất biến kế toán | ghi sổ, đảo, khoá kỳ, đối soát | chỉ Accounting Kernel ghi sổ |
| INT | Tích hợp / adapter / connector | connector POS, adapter REST / MCP | app hoặc extension |
| EVT | Sự kiện / đồng bộ | outbox, subscriber idempotent | cơ chế ở lõi; xử lý ở app |
| UIX | Giao diện | DataGrid, form nghiệp vụ | web-shell / ui-kit hoặc app |
| TRS | Tin cậy / chẩn đoán / phục hồi | selfcheck, evidence, doctor | lõi chung; bất biến ở app |
| DEV | Công cụ phát triển | CLI, codegen, LCQ | chỉ dev, không vào sản phẩm |
| TST | Test / fixture / oracle | golden test, oracle số dư | repo chủ nghiệp vụ / hợp đồng |
| ADP | Tương thích / keo nối có hạn | alias, wrapper, bridge cũ → lõi | repo tiêu thụ / chủ hợp đồng |

Một hàm có thể vừa FIN vừa GRD; adapter route HTTP là INT dù gọi kernel. Helper nội bộ nhỏ gắn vào năng lực của cha, không cần trang riêng.

### 10.2. Đưa luật tới người đóng góp

Khối chung [`templates/loi-truoc/AGENTS-khoi.md`](../../templates/loi-truoc/AGENTS-khoi.md) mục 5 "Thư viện trước" và bốn dòng của [mẫu PR](../../templates/loi-truoc/pull_request_template.md) mang §10 tới mọi repo đã có dấu `bizcity:loi-truoc@1`. Đồng bộ: `node ../bizcity-platform/tools/agents-block.mjs --repo <repo> --write` (thay đúng phần có dấu, giữ phần riêng của repo); SC-STD-4 cảnh báo bản chép cũ.
