# PHASE-005 — Lean Code: bánh cóc chất lượng mã, nợ kỹ thuật không được tăng

<!-- [2026-12-10 08:06 PM Johnny Chu - Chu Hoàng Anh] LCQ-00 — phase xuyên repo thứ năm: chủ giao đặc tả BIZCITY-PROPOSAL-LCQ-001 0.1.0 (2026-12-10), duyệt bốn quyết định Q-LCQ-1…4 theo báo cáo kiểm kê LCQ-00. -->

> **Áp dụng cho:** bizcity-platform (chuẩn, sổ nợ, bộ so nợ, skill, mẫu) · open-ketoan · open-silk (pilot) · open-cake · open-kiot · repo nghiệp vụ sau này (rollout)
> **Trạng thái:** ◐ — LCQ-00 xong ([20-KIEM-KE-LCQ-00](20-KIEM-KE-LCQ-00.md)); Q-LCQ-1…4 chốt 2026-12-10; chuẩn [`bizcity_code_quality@1`](../../standard/BIZCITY-CODE-QUALITY-v1.md) **0.1.0-draft**; còn LCQ-01…07.
> **Nguồn yêu cầu:** `BIZCITY-LEAN-CODE-SKILL-IMPLEMENTATION-SPEC.md` (BIZCITY-PROPOSAL-LCQ-001 0.1.0, đề xuất của chủ, 2026-12-10; không chép vào repo). Tên lệnh, đường dẫn, mã `LCQ-Kxx`, `LCQ-ATxx`, ngưỡng trong đặc tả là **đề xuất**; chỉ thành chuẩn khi có tệp chuẩn trên `main` và phép kiểm chạy được.

## 0. Một câu

**Mã mới phải đạt chuẩn, mã được sửa không được làm nợ tăng, và mọi tuyên bố "đã tối ưu" phải có số đo trước / sau.** Không dựng analyzer, sổ bằng chứng, sổ lỗi hay thang điểm thứ hai: dùng công cụ có sẵn (ESLint, SonarJS, jscpd, dependency-cruiser, Knip) qua adapter, sổ nợ theo mô hình `*.no.json` đã chạy ở open-silk, bằng chứng qua [`bizcity_verification_run@1`](../../standard/BIZCITY-VERIFICATION-RUN-v1.md), bài học qua Failure Ledger.

## 1. Quyết định đã chốt (2026-12-10 — Q-LCQ-1…4)

| Mã | Câu hỏi | Quyết định |
|---|---|---|
| Q-LCQ-1 | `eslint-plugin-sonarjs` 3.x là LGPL-3.0-only (các công cụ khác MIT) | **Chấp nhận khi chỉ dùng lúc dev / CI**: `devDependencies` hoặc bản ghim ngoài cây sản phẩm; không đóng gói vào bản phát hành, không chép mã plugin. Repo nào không muốn thì tắt adapter SonarJS — chỉ số cognitive khi đó là `NOT_MEASURED`, không phải PASS. |
| Q-LCQ-2 | Repo riêng `lean-code-skill` hay để trong platform? | **Theo đề xuất kiểm kê: trước mắt ở `bizcity-platform`** (`skills/lean-code/`, bộ so nợ ở `tools/`). Tách repo `hoanganh8389/lean-code-skill` khi có nhu cầu dùng độc lập ngoài hệ được chứng minh (LDT-02, R-PLAT-3). Tên repo đã kiểm: còn trống (2026-12-10). |
| Q-LCQ-3 | Mã phase, mã luật, mã chuẩn | Phase **PHASE-005**, gói việc **LCQ-00…07**. Luật trong chuẩn dùng **`R-STD-LCQ-*`** (R-PLAT-7), thay `LCQ-R01…06` của đặc tả. Chuẩn **`bizcity_code_quality@1`**, trụ cột **T7**. Mã `LCQ-Kxx` chỉ là nhãn nháp; đã có mã trong danh mục thì dùng mã đó (bảng ánh xạ ở chuẩn §7). |
| Q-LCQ-4 | Pilot chạy chế độ nào? | **Pilot trên open-ketoan và open-silk.** Mọi chỉ số ở chế độ **advisory** (báo, không chặn), trừ ba phép so base / head chạy **fail-closed**: (1) phát hiện mới, (2) phát hiện cũ tăng mức hoặc tăng số lần, (3) cạnh phụ thuộc vòng mới. Ngưỡng tuyệt đối (complexity ≤ 10…) chưa chặn mã cũ. |

## 2. Việc theo gói (theo cổng thoát, không hẹn thời lượng)

| Gói | Repo chủ trì | Việc | Cổng thoát | Trạng thái |
|---|---|---|---|---|
| LCQ-00 | bizcity-platform | kiểm kê HEAD ba repo, công cụ, chỉ số đang có; đo thử open-ketoan; khoảng trống, trùng tên, quyết định | chủ duyệt Q-LCQ-1…4 | ✔ #108 |
| LCQ-01 | bizcity-platform | chuẩn `BIZCITY-CODE-QUALITY-v1.md` lên bản chủ duyệt; ADR phụ thuộc công cụ phân tích (R-PLAT-5: chỉ dev / CI, ghim phiên bản, checksum) | `standard-check` ĐẠT; chủ duyệt văn bản + ADR | ◐ chuẩn 0.2.0-draft; [ADR-0002](../../adr/ADR-0002-cong-cu-phan-tich-ma-chi-dev-ci.md) **chấp nhận** 2026-12-10 <!-- [2026-12-10 08:52 PM Johnny Chu - Chu Hoàng Anh] LCQ-01 --> <!-- [2026-12-10 08:47 PM Johnny Chu - Chu Hoàng Anh] LCQ-01 --> |
| LCQ-02 | bizcity-platform | `schema/code-quality/` (báo cáo, sổ nợ, ngoại lệ) + vector đúng / sai; `tools/code-quality-check.mjs` **không phụ thuộc gói ngoài**: đọc báo cáo analyzer (JSON / SARIF), lập dấu vân, so base / head với sổ nợ, kiểm ngoại lệ hết hạn, thiếu công cụ ⇒ BLOCKED; `--self-test` vào `npm test` | tự kiểm đủ ca LCQ-AT01…05, 08…10, 13, 18 bằng fixture | ◐ SC-LCQ-1 (29 vector, 8 đột biến) + SC-LCQ-2 trong `npm test`; chạy thật trên bản xuất open-ketoan. Chưa: AT04 (cần diff symbol), AT18 (đổi phiên bản analyzer) <!-- [2026-12-10 08:47 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 --> |
| LCQ-02b | bizcity-platform | chế độ `check --changed --base <sha>`: chỉ quét ESLint trên tệp đổi, so phát hiện của tệp đổi với sổ nợ; jscpd / dependency-cruiser vẫn quét đủ ở CI / theo lịch | đủ nhanh cho hook trước khi đẩy; quét đủ vẫn là nguồn chính | ☑ `--changed <base>` (chuẩn §5a); open-ketoan: 0,9 s không đổi, 7,6 s một tệp mới so với 4 phút 49 giây quét đủ <!-- [2026-12-10 08:52 PM Johnny Chu - Chu Hoàng Anh] LCQ-01 --> <!-- [2026-12-10 10:19 PM Johnny Chu - Chu Hoàng Anh] LCQ-02b --> |
| LCQ-03 | bizcity-platform | `skills/lean-code/SKILL.md` + `EVAL.md` (khuôn Failure Ledger skill); khối chỉ dẫn **trong khối chung `templates/loi-truoc/`** (mục "Thư viện trước") + `tools/agents-block.mjs` đồng bộ vào repo | EVAL có ca âm (gộp hai hàm khác nghiệp vụ, cắt hàm vụn, sửa sổ nợ để qua cổng); bốn repo dùng lõi có khối mới | ◐ khối + mẫu PR + công cụ đồng bộ (thư viện năng lực sống, [30](30-THU-VIEN-NANG-LUC-SONG.md)); còn skill / EVAL và PR đồng bộ ở open-ketoan, open-silk, open-cake, open-kiot <!-- [2026-12-10 09:17 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 --> |
| LCQ-04 | open-ketoan · open-silk | pilot: tệp khoá chính sách, cấu hình adapter, quét đủ trên SHA duyệt, phân loại dương tính giả, sổ nợ ban đầu có người duyệt; gắn vào `.githooks/pre-push` / chuỗi kiểm sẵn có | hai sổ nợ có SHA + bằng chứng; phạm vi rõ; không PASS giả | ☐ — giữ chỗ ở CLAIMS của từng repo trước khi làm |
| LCQ-05 | open-silk · bizcity-platform | gắn phép kiểm `code-quality` vào `trust-rubric.json` (không đổi trọng số trụ cột); ghi lượt kiểm qua `ghi-bang-chung.mjs` / `bizcity_verification_run@1`; lỗi lặp lại ⇒ Failure Ledger | đỏ trước / xanh sau trên fixture; không sổ thứ hai | ◐ sổ tập trung ở bizcity-platform (chủ chốt 2026-12-10): `record` → `ledger/code-quality/<repo>/` (`bizcity_verification_run@1`), [bảng điểm](../../../ledger/code-quality/BANG-DIEM.md), SC-LCQ-3; lượt đầu open-ketoan. Còn: phép kiểm trong trust-rubric của open-silk (chờ pilot open-silk) <!-- [2026-12-10 10:51 PM Johnny Chu - Chu Hoàng Anh] LCQ-05 --> |
| LCQ-06 | open-cake · open-kiot · repo mới | rollout theo nấc advisory → calibrated → enforced; repo PHP cần adapter riêng (chưa có ⇒ `BLOCKED`, không phải đạt) | ma trận repo có độ phủ và chỗ chặn | ◐ open-cake #35 (sổ nợ 98 mục), open-kiot #23 (2 mục) — nấc chỉ báo; chủ duyệt sổ nợ 2026-12-11; lượt đầu đã ghi `ledger/code-quality/` (open-cake 2d322c80 98 · open-kiot 192e3cd8 2, PASS) <!-- [2026-12-11 12:13 AM Johnny Chu - Chu Hoàng Anh] LCQ-06 --> <!-- [2026-12-11 12:02 AM Johnny Chu - Chu Hoàng Anh] LCQ-06 --> |
| LCQ-07 | theo nhu cầu | bản đồ symbol, ứng viên trùng ngữ nghĩa, mutation (StrykerJS), property test (fast-check), đo đường nóng (tinybench) | chỉ khi có bằng chứng lợi ích | ☐ |

> **Phân vai** (giống PHASE-003, PHASE-004): nhóm Lõi làm cơ chế (chuẩn, schema, bộ so nợ, skill, mẫu); repo nghiệp vụ làm sổ nợ, phân loại phát hiện và quyết định trả nợ. Không sửa repo khác trong PR của repo này.

## 3. Ràng buộc

- **Dùng lại, không dựng mới:** sổ nợ theo mô hình `tools/*.no.json` của open-silk (khớp `key#dấu vân`, chỉ được giảm); bằng chứng là `bizcity_verification_run@1`; bài học là Failure Ledger; điểm Trust là `trust-rubric.json`; trùng lõi là PE08. Không bảng, dịch vụ, gói chạy hay registry mới.
- **Không phụ thuộc lúc chạy:** analyzer chỉ ở dev / CI; bản cài sản phẩm không có analyzer (LCQ-AT15).
- **Không làm đẹp số:** không thu hẹp phạm vi quét, nâng ngưỡng, thêm chú thích tắt luật, tách hàm vô nghĩa hay sửa sổ nợ để qua cổng (chuẩn R-STD-LCQ-7).
- **Sự thật kế toán đứng trên điểm mã:** refactor chạm ghi sổ, tiền, giá vốn, thuế, tenant phải có test đối chiếu kết quả (LCQ-AT11); điểm mã tăng không bù được.
- **Không ép dừng việc đang chạy:** open-ketoan PHASE-045 / 046 không dừng để tái cấu trúc; bánh cóc chỉ chặn nợ **mới**.
