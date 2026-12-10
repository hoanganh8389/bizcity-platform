# ADR-0003: Bộ trích symbol cho Bizcity Open Library — TypeScript Compiler API, không phụ thuộc mới

<!-- [2026-12-10 11:06 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 — ADR bộ trích symbol (lát V2-1, PHASE-005 · 30). Chủ chốt Q-LCL-5 ngày 2026-12-10: "TypeScript Compiler API để trích symbol; TypeDoc hỗ trợ trình bày"; chủ đồng ý bắt đầu ADR-0003 cùng ngày. ADR này ghi cách làm, chờ chủ duyệt. -->

**Trạng thái:** **Chấp nhận** — chủ dự án duyệt 2026-12-10 <!-- [2026-12-10 11:08 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 — chủ duyệt ADR-0003 ("duyệt và merge") --> · **Ngày:** 2026-12-10 · **Mức:** K1 (thêm công cụ và khuôn, không đổi hành vi app nào) · **Phase:** [PHASE-005](../phases/PHASE-005-LEAN-CODE/README.md) · [30 — thư viện năng lực sống](../phases/PHASE-005-LEAN-CODE/30-THU-VIEN-NANG-LUC-SONG.md) lát V2-1

## Bối cảnh

Bizcity Open Library (Q-LCL-1) cần một **kiểm kê symbol** cho mỗi repo: hàm, lớp, kiểu, hằng, action, sự kiện, hook, component, kèm chữ ký, mô tả, vai trò (16 nhóm FND … ADP, chuẩn [`bizcity_code_quality@1`](../standard/BIZCITY-CODE-QUALITY-v1.md) §10.1) và nguồn gốc từng trường (R-STD-LCQ-16). Bản công khai hiển thị ở `bizcity.vn/developers/` trên WordPress (Q-LCL-2, 3), chỉ gồm mục trong danh sách cho phép (Q-LCL-4).

Q-LCL-5 chốt TypeScript Compiler API để trích, TypeDoc để trình bày. R-PLAT-5 cấm thêm phụ thuộc khi chưa có ADR. Hai repo pilot (open-ketoan, open-silk) đã ghim `typescript` 5.6.3 trong `tools/lean-code/` theo [ADR-0002](ADR-0002-cong-cu-phan-tich-ma-chi-dev-ci.md).

## Quyết định

1. **Không phụ thuộc mới ở lát này.** `tools/symbol-inventory.mjs` của bizcity-platform chỉ dùng thư viện chuẩn của Node và **nạp `typescript` từ thư mục công cụ của repo app** (`tools_dir` trong `bizcity.code-quality.json`), giống cách `code-quality-check` nạp analyzer. Thiếu `typescript` ở đó ⇒ `BLOCKED`, không tự cài, không gọi mạng.
2. **TypeDoc để lát trình bày (V2-6).** Khi cần, ghim đúng phiên bản trong cùng thư mục công cụ (chỉ dev, theo ADR-0002), không vào gói phát hành. Lát V2-1 không dùng TypeDoc: dữ liệu kiểm kê là nguồn, TypeDoc chỉ là một cách hiển thị.
3. **Đọc bằng chương trình TypeScript của repo** (`tsconfig` mà chính sách khai, mặc định `tsconfig.base.json`), trong phạm vi `paths` / `exclude` của chính sách — cùng phạm vi với Lean Code, để hai sổ nối được với nhau theo tệp và đoạn neo.
4. **Khuôn mới `bizcity_symbol_inventory@1`** (`schema/symbol-inventory/`, vector + bộ kiểm SC-SYM-*, trong `npm test`). Mỗi symbol có:

   | Trường | Nguồn | Ghi chú |
   |---|---|---|
   | `id` | trích | symbol công khai của gói: `<tên gói>#<tên export>` (đổi tệp trong gói không đổi `id`); còn lại: `<đường dẫn>#<tên đầy đủ>`. Định danh bền qua đổi tên là việc của lát V2-2 (biên nhận thay đổi), không đoán ở đây |
   | `kind`, `name`, `path`, `line`, `exported`, `signature` | trích | `line` chỉ để tham khảo; `signature` in bằng checker, cắt ở 400 ký tự |
   | `summary` | trích (TSDoc) | câu đầu của chú thích TSDoc; không có ⇒ `UNKNOWN` |
   | `role` | **khai** | chỉ từ thẻ TSDoc `@bizcity-role <MÃ>` (một vai chính, tuỳ chọn vai phụ). Không có thẻ ⇒ `UNKNOWN`. **Không suy vai trò** ở bản công khai; bản nội bộ được ghi gợi ý với nguồn `inferred` |
   | `layer` | khai | từ nhãn tệp `// @bizcity-layer <lớp>` (R-STD-3) |
   | `public` | trích + danh sách cho phép | xem quyết định 5 |

   Mọi trường không chắc mang `source: extracted | declared | inferred | verified | unknown`; `UNKNOWN` / `NOT_APPLICABLE` có lý do. Không ghi tác giả ở lát này (ghi công là V2-2, theo bằng chứng PR, không theo `git blame` — R-STD-LCQ-14).
5. **Hai bản, một nguồn.**
   - **Nội bộ:** đầy đủ, sinh tại máy dev / CI, **không commit** (tệp tạm như báo cáo Lean Code).
   - **Công khai:** lọc theo **danh sách cho phép tập trung** `library/allowlist.json` ở bizcity-platform (Q-LCL-4): repo nào, gói nào, chỉ symbol export ở điểm vào của gói phát hành. Sinh **theo bản phát hành** (V2-5) vào `library/<repo>/<phiên bản>.json`, qua PR có người duyệt. Đây là dữ liệu tĩnh WordPress đọc ở `bizcity.vn/developers/` (cách nạp vào WordPress là việc của V2-6).
6. **Chỉ báo trước, chặn sau pilot** (Q-LCL-8): bộ trích không làm cổng ở lát này. Sau pilot mới bàn các cổng như "API công khai mới phải có `summary` và `@bizcity-role`".
7. **Không lộ dữ liệu:** bản công khai không chứa đường dẫn máy, email, chuỗi bí mật; bộ kiểm dùng lại danh sách rò rỉ của `verification-run-check` (R-VR-9).

## Hệ quả

- Repo app không thêm gì ở lát này ngoài thẻ `@bizcity-role` khi người đóng góp viết TSDoc (đã có trong khối "Thư viện trước"). Repo chưa có `tools/lean-code` thì cần cài thư mục đó trước (cùng bước với Lean Code).
- **Thử nhanh 2026-12-10 trên open-silk** (bản nháp, không commit; `typescript` 5.6.3 nạp từ `tools/lean-code`, `packages/*/src` trừ test / `.d.ts`): 311 tệp, đọc + dựng checker **2,6 giây**; **4.630 export** (1.604 hàm, 1.159 biến / hằng, 918 interface, 520 kiểu, 399 export lại ở tệp chỉ mục, 30 lớp); **47 %** có mô tả TSDoc, **0 %** có `@bizcity-role`. Bộ trích thật phải gộp export lại về khai báo gốc (không đếm trùng).
- Thử trên open-silk trước, rồi open-ketoan. Đo thời gian và cỡ tệp, ghi vào PHASE-005 · 30.
- Phần lớn symbol hôm nay sẽ có `role: UNKNOWN` — đó là số thật, không phải lỗi. Bảng điểm thư viện sẽ đếm tỷ lệ có vai trò / có mô tả theo repo, như sổ nợ Lean Code.

## Phương án đã bỏ

- **TypeDoc làm bộ trích chính:** đầu ra hướng trình bày, phụ thuộc nặng hơn, khó gắn nguồn gốc từng trường và vai trò khai báo. Giữ cho lát trình bày (Q-LCL-5).
- **ts-morph:** tiện nhưng thêm một phụ thuộc bọc quanh chính Compiler API; không cần cho phạm vi này.
- **Thêm `typescript` vào `devDependencies` của bizcity-platform:** trái R-PLAT-5 và lệch phiên bản TypeScript của từng repo app.
- **Suy vai trò bằng tên tệp / AI cho bản công khai:** trái R-STD-LCQ-16 (không bịa); chỉ gợi ý `inferred` ở bản nội bộ.
- **Commit bản kiểm kê đầy đủ mỗi lần đổi mã:** nặng và lộ cấu trúc nội bộ; chỉ commit bản công khai theo bản phát hành.
