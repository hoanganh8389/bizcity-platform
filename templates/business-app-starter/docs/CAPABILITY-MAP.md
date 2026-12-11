# Bản đồ năng lực — <tên app>

<!-- [2026-12-11 09:35 PM Johnny Chu - Chu Hoàng Anh] BAS-02 — mẫu tài liệu Business App Starter cho repo nghiệp vụ -->

> Một dòng cho mỗi năng lực bài toán cần. Bảng tài liệu trong repo, **không** phải registry lúc chạy. Cập nhật dòng bị ảnh hưởng trong cùng PR. Học được gì thì ghi `docs/learning/obs-<NNNN>.json` theo `bizcity_capability_learning@1`; dòng này chỉ trỏ tới, không chép.

**Quyết định:** `REUSE` (dùng thẳng API công khai) · `ADAPT` (adapter tối thiểu qua extension point) · `A` (đề xuất lên lõi — Core Admission, không tự duyệt) · `B` (`src/core-candidate/`, dấu `@bizcity-core-candidate`) · `C` (nghiệp vụ riêng của app).
**Chỉ mục:** `OK` · `INDEX_STALE` (đã kiểm source tại tag) · `NOT_FOUND` (đã tra, không có — kèm câu tra). `BLOCKED` / `UNKNOWN` không tính là xong; `NOT_APPLICABLE` phải có lý do.

| Năng lực | Yêu cầu (BUSINESS-SPEC §) | Câu tra VI / EN | Bản ghim | Chỉ mục | Tìm thấy (symbol / hợp đồng / locator đã kiểm) | Quyết định | Lý do | PR | Bằng chứng (run_id) |
|---|---|---|---|---|---|---|---|---|---|
| <vd: chứng từ điều chuyển> | §3, §4 | "chuyển kho" / "stock transfer" | <0.8.0-beta.N> | OK | <import … from '@bizcity/…'> | REUSE | <đúng trách nhiệm, đủ> | | |
