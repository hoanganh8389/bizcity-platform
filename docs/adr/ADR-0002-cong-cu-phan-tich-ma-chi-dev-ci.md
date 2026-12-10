# ADR-0002: Công cụ phân tích mã chỉ ở dev / CI, ghim trong thư mục công cụ của repo app

<!-- [2026-12-10 08:47 PM Johnny Chu - Chu Hoàng Anh] LCQ-01 — ADR phụ thuộc analyzer cho bizcity_code_quality@1 (R-PLAT-5, R-STD-LCQ-9); chủ đã chốt Q-LCQ-1 (SonarJS LGPL chỉ dev / CI) ngày 2026-12-10, ADR này ghi cách làm. -->

**Trạng thái:** **Chấp nhận** — chủ dự án duyệt 2026-12-10 <!-- [2026-12-10 08:52 PM Johnny Chu - Chu Hoàng Anh] LCQ-01 — chủ duyệt ADR-0002 ("Duyệt ADR-0002 rồi merge #109"); hai câu mở ở Hệ quả chưa trả lời ⇒ đi theo đề xuất, ghi ở mục "Theo đề xuất" --> · **Ngày:** 2026-12-10 · **Mức:** K1 (thêm công cụ và khuôn, không đổi hành vi app nào) · **Phase:** [PHASE-005](../phases/PHASE-005-LEAN-CODE/README.md) LCQ-01

## Bối cảnh

[`bizcity_code_quality@1`](../standard/BIZCITY-CODE-QUALITY-v1.md) cần số đo độ phức tạp, trùng lặp và phụ thuộc vòng. Kiểm kê LCQ-00 cho thấy không repo nào đang có ESLint, SonarJS, jscpd hay dependency-cruiser. R-PLAT-5 cấm thêm phụ thuộc khi chưa có ADR, còn R-STD-LCQ-9 cấm thêm phụ thuộc lúc chạy chỉ để phân tích mã. Q-LCQ-1 đã chấp nhận `eslint-plugin-sonarjs` (LGPL-3.0-only) với điều kiện chỉ dùng ở dev / CI.

## Quyết định

1. **bizcity-platform không có phụ thuộc.** `tools/code-quality-check.mjs` chỉ dùng thư viện chuẩn của Node. Nó đọc chính sách, chuẩn hoá kết quả analyzer, lập dấu vân, so với sổ nợ, kiểm ngoại lệ (SC-LCQ-1, SC-LCQ-2 trong `npm test`).
2. **Analyzer nằm ở repo app, trong một thư mục công cụ riêng** do chính sách khai (`tools_dir`, đề xuất `tools/lean-code/`). Thư mục này có `package.json` + lockfile riêng, **không** là thành viên workspace, **không** nằm trong `dependencies` / `devDependencies` của gói phát hành. Bản cài sản phẩm không chứa analyzer (LCQ-AT15).
3. **Ghim đúng phiên bản** (không dùng `^` / `~`), theo bộ đã thử ở LCQ-00:

   | Gói | Phiên bản | Giấy phép | Dùng |
   |---|---|---|---|
   | `eslint` | 9.39.5 | MIT | cyclomatic, độ sâu, tham số, độ dài hàm |
   | `typescript-eslint` | 8.75.0 | MIT | đọc TS / TSX |
   | `eslint-plugin-sonarjs` | 3.0.7 | LGPL-3.0-only | cognitive complexity — chỉ dev / CI (Q-LCQ-1); tắt được, khi tắt chỉ số là `NOT_MEASURED` |
   | `jscpd` | 4.3.0 | MIT | trùng token |
   | `dependency-cruiser` | 16.10.4 | MIT | phụ thuộc vòng |

   `typescript` dùng bản repo app đang ghim. Lockfile của thư mục công cụ là bằng chứng phiên bản; báo cáo quét ghi phiên bản thật đọc từ `node_modules` (`analyzers[].version`, `plugins`).
4. **Đổi phiên bản analyzer = đổi chính sách:** cập nhật `policy_version`, quét lại, PR đổi sổ nợ có người duyệt. Băm chính sách lệch sổ nợ thì cổng BỊ CHẶN (R-STD-LCQ-7).
5. **Không cài lúc chạy cổng.** `scan` không gọi mạng; thiếu gói ⇒ `missing` ⇒ BỊ CHẶN (R-STD-LCQ-8). Cài là bước riêng của dev / CI (`npm ci --prefix tools/lean-code` hoặc tương đương với pnpm).
6. **Chú thích tắt luật trong mã không có tác dụng** khi quét (`noInlineConfig`), để không che được nợ (R-STD-LCQ-7).

## Hệ quả

- Repo pilot (LCQ-04) thêm: `bizcity.code-quality.json`, `tools/lean-code/{package.json, lockfile}`, sổ nợ ban đầu, và gắn `check` vào hook / chuỗi kiểm sẵn có. Mọi thứ khác không đổi.
- Thời gian quét đủ open-ketoan trên máy dev Windows: 6–9 phút (ESLint ≈ 1 phút, jscpd ≈ 2–4 phút, dependency-cruiser < 1 phút, cộng nạp). Quá chậm cho pre-push mỗi lần; pilot cần quét theo tệp đổi hoặc chỉ chạy đủ ở CI / theo lịch. Đây là việc của LCQ-04 và được đo ở đó.
- Sổ nợ ban đầu của open-ketoan có 3.356 mục, nặng ≈ 0,96 MB JSON. Chấp nhận được cho Git, nhưng chủ cân nhắc ở LCQ-04: giữ `anchor` (cần cho ghép nợ đã dời) hay tách sổ theo vùng.

## Theo đề xuất (chủ chưa chốt riêng, 2026-12-10)

- **Thời điểm quét:** quét đủ ở CI / theo lịch; hook trước khi đẩy chỉ quét tệp đổi (cần chế độ `--changed`, việc LCQ-02b). Tới khi có `--changed`, pilot chạy `check` bằng lệnh tay, không gắn vào hook.
- **Sổ nợ:** một tệp mỗi repo, giữ `anchor` (cần để ghép nợ đã dời). Xem lại khi sổ vượt 2 MB.

## Phương án đã bỏ

- **Đặt analyzer vào `devDependencies` của bizcity-platform rồi chạy từ đó:** platform phải có phụ thuộc (trái R-PLAT-5), và phiên bản analyzer không ghim theo từng repo được.
- **`npx <gói>@<phiên bản>` lúc quét:** cần mạng, không có lockfile cho phụ thuộc bắc cầu, không tái lập được.
- **SonarQube server:** nặng, cần dịch vụ, trái LDT-05 / LDT-02.
- **Tự viết bộ đo độ phức tạp bằng TypeScript Compiler API:** trùng công cụ trưởng thành, trái nguyên tắc "không tự viết analyzer" của đặc tả.
