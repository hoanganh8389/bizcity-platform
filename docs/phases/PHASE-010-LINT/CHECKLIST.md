# PHASE-010 — Checklist

<!-- [2026-12-14 10:18 PM Johnny Chu - Chu Hoàng Anh] LINT-00 -->

Ký hiệu: ☐ chưa · 🟡 đang · ✅ xong · ⛔ chờ. "Xong" = có mã hoặc tài liệu, test và bằng chứng trong nhánh; chưa có nghĩa là đã vào `main`.

| Mã | Việc và điều kiện nghiệm thu | Trạng thái |
|---|---|---|
| LINT-00 | Kiểm toán năm repo, LobeHub, ALint; có commit | ✅ |
| LINT-01 | Danh bạ, schema, năm bộ dò, vector, cổng, đệm; SC-LINT-1…4 | ✅ |
| LINT-02 | Quét bốn repo, ghi sổ bằng chứng, bảng điểm sinh | ✅ |
| LINT-03 | Hiệu chỉnh trên mã thật, nhãn, sửa báo nhầm và bỏ sót | ✅ |
| LINT-04 | Adapter ALint; thử đường ống bằng model giả | ✅ |
| LINT-05 | Khối AGENTS dùng chung, Starter có `bizcity.lint.json` | ✅ |
| LINT-06 | open-silk: chính sách, sổ nợ, bọc lệnh, test đơn vị khác sửa / xoá bị từ chối (#718) <!-- [2026-12-14 10:35 PM Johnny Chu - Chu Hoàng Anh] LINT-06 --> | ✅ |
| LINT-07 | open-ketoan: giữ chỗ (#1761), chính sách và sổ nợ (#1762) <!-- [2026-12-14 10:35 PM Johnny Chu - Chu Hoàng Anh] LINT-07 --> | ✅ |
| LINT-08 | open-cake, open-kiot nhận chuẩn: chính sách về repo, sổ nợ rỗng, Lint chạy trong `pnpm test`. open-cake #49, open-kiot #41 (8328447) merged; chính sách tạm ở ledger/lint/policies đã bỏ <!-- [2026-12-15 06:40 PM Johnny Chu - Chu Hoàng Anh] LINT-17 · [2026-12-15 06:29 PM Johnny Chu - Chu Hoàng Anh] LINT-18 --> | ✅ |
| LINT-09 | Đồng bộ khối AGENTS: open-silk, open-ketoan xong; open-cake xong (#49), open-kiot xong (#41) — `agents-block --repo` ĐẠT cả hai <!-- [2026-12-14 10:35 PM Johnny Chu - Chu Hoàng Anh] LINT-09 · [2026-12-15 06:40 PM Johnny Chu - Chu Hoàng Anh] LINT-17 · [2026-12-15 06:29 PM Johnny Chu - Chu Hoàng Anh] LINT-18 --> | 🟡 |
| LINT-12 | App dựng từ khuôn của open-silk có sẵn Lint (open-silk #720): `paths: ["."]`, sổ nợ rỗng không bị chặn khi luật lên bản <!-- [2026-12-14 11:08 PM Johnny Chu - Chu Hoàng Anh] LINT-12 --> | ✅ |
| LINT-13 | Lint tự chạy ở open-silk: bước của `pnpm test` (`kiem-lint --in-test`, open-silk #724) <!-- [2026-12-15 06:40 PM Johnny Chu - Chu Hoàng Anh] LINT-17 --> | ✅ |
| LINT-14 | Lint tự chạy ở open-ketoan: bước chỉ báo trong hook pre-push, `npm run lint:opensilk` quét cả repo (giữ chỗ #1866, mã #1867) <!-- [2026-12-15 06:40 PM Johnny Chu - Chu Hoàng Anh] LINT-17 --> | ✅ |
| LINT-17 | Lượt quét thật ngày 15/12 trên `main` cả bốn repo, không đệm, ghi sổ + bảng điểm: open-ketoan 2350 tệp, open-silk 824, open-cake 199, open-kiot 50 (nhánh #41, đo lại trên main 8328447 cùng kết quả); 0 phát hiện; LINT-004 còn 1 / 2 / 8 lệnh ghi trên bảng chưa biết ở ketoan / silk / cake <!-- [2026-12-15 06:40 PM Johnny Chu - Chu Hoàng Anh] LINT-17 --> | ✅ |
<!-- [2026-12-15 06:31 PM Johnny Chu - Chu Hoàng Anh] LINT-18 — sửa giờ dấu (không sửa dấu cũ): các dấu LINT-17 ghi 06:40 PM, giờ thật 06:01 PM (commit 7fd9b7f) -->
| LINT-19 | LINT-006 no-silent-copy-drift: `copies` trong chính sách, so dấu băm bản đã duyệt, vector 3 xấu / 4 tốt, test đệm và lệch đã duyệt (open-ketoan S047-44, open-silk PHASE-008 SUC-08a) <!-- [2026-12-15 03:40 PM Võ Hoàng] LINT-19 (đóng góp) --> | 🟡 |
| LINT-10 | Lượt semantic thật đầu tiên: chủ chọn provider, cho phép gửi mã, đặt hạn mức | ⛔ |
| LINT-11 | Người rà độc lập gán nhãn; đủ điều kiện mới đề nghị nâng nấc | ⛔ |
