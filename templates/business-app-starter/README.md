# Business App Starter — bộ tài liệu mẫu cho repo nghiệp vụ

<!-- [2026-12-11 09:35 PM Johnny Chu - Chu Hoàng Anh] BAS-02 — mẫu tài liệu Business App Starter cho repo nghiệp vụ -->

Bộ này **là tài liệu, chưa phải app chạy được**. Dùng cùng app tạo từ open-silk `templates/tarball-app` (hoặc `bizcity template create`). Lối cài chính: skill `opensilk-init` (opensilk-skills) — cài bộ này, ghim SHA bizcity-platform, không ghi đè nội dung app đã có (PHASE-006 BAS-03).

| Tệp | Ai điền | Dùng để |
|---|---|---|
| `docs/BUSINESS-SPEC.md` | **người làm nghiệp vụ** (không cần biết kỹ thuật) | mô tả bài toán bằng ví dụ đầu vào / đầu ra tính tay |
| `docs/00-CANON.md` | agent, người làm nghiệp vụ duyệt | mục đích app, ai là chủ dữ liệu, năm câu trục / sổ (APP-SKELETON §1), chuẩn đang ghim |
| `docs/CAPABILITY-MAP.md` | agent | từng năng lực: đã tra gì, ở bản lõi nào, dùng lại / tự viết, vì sao |
| `docs/ACCEPTANCE.md` | agent, người làm nghiệp vụ duyệt ví dụ | khi nào coi là xong: ví dụ tính tay, ca phải bị từ chối, bằng chứng |
| `AGENTS.md`, `CLAUDE.md`, `.github/pull_request_template.md` | công cụ | khối chung Lõi trước / Thư viện trước do `tools/agents-block.mjs --write` chèn; phần riêng của app viết ngoài khối |

Cài tay (khi chưa có BAS-03): chép thư mục này vào gốc app, rồi `node <bizcity-platform>/tools/agents-block.mjs --repo <app> --write`. Không sửa tay bên trong khối `bizcity:loi-truoc@1`.

Chuẩn gốc (không chép, chỉ trỏ): `BIZCITY-APP-SKELETON-v1`, `BIZCITY-CORE-FIRST-v1`, `BIZCITY-CAPABILITY-LEARNING-v1`, `BIZCITY-CODE-QUALITY-v1` §10, `BIZCITY-VERIFICATION-RUN-v1`, skill `library-first`. Chuẩn khác mẫu thì theo chuẩn và sửa mẫu.
