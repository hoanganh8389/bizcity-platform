# Nghiệm thu — <tên app>

<!-- [2026-12-11 09:35 PM Johnny Chu - Chu Hoàng Anh] BAS-02 — mẫu tài liệu Business App Starter cho repo nghiệp vụ -->

> Xong = mọi dòng dưới **ĐẠT có bằng chứng**. `SKIP` / `UNKNOWN` / `PARTIAL` / `BLOCKED` không phải ĐẠT. Không sửa số mong đợi cho khớp kết quả phần mềm.

## 1. Ví dụ có số (từ BUSINESS-SPEC §4)

| # | Ví dụ | Phép thử | Kết quả | Bằng chứng (run_id) |
|---|---|---|---|---|
| 1 | | | ☐ | |

## 2. Ca phải bị từ chối (BUSINESS-SPEC §5) và bất biến

| # | Ca | Phép thử | Kết quả |
|---|---|---|---|
| 1 | gửi lặp cùng khoá ⇒ ghi một lần | | ☐ |
| 2 | khác đơn vị / chi nhánh ⇒ từ chối, không tác dụng phụ | | ☐ |
| 3 | thử ghi sổ kế toán trực tiếp ⇒ bị chặn | | ☐ |

Phép thử bất biến quan trọng phải **đỏ khi cố tình làm sai** (đột biến) — ghi đã thử.

## 3. Chạy thật

- Smoke: app khởi động trên Universal App Runner, readiness `READY` — <lệnh, kết quả>.
- Bằng chứng: `bizcity_verification_run@1` — run_id, SHA, bản lõi, lệnh, môi trường. CI khoá thì ghi rõ là chạy cục bộ.
- Ghi lượt: `npx bizcity-evidence run --kind acceptance --scope full -- <lệnh test>` (`@bizcity/testing`; sổ cục bộ `.bizcity/evidence/` — thêm vào .gitignore; chép `manifest.json` của lượt chốt vào `evidence/runs/<run_id>.json`). <!-- [2026-12-11 11:47 PM Johnny Chu - Chu Hoàng Anh] PHASE-006 — BAS-07 -->

## 4. Chất lượng mã

- LCQ: không thêm / tăng nợ (`bizcity_code_quality@1`), phạm vi quét ghi rõ.
- LOC nghiệp vụ / tổng LOC cùng phạm vi — đo trước / sau.

## 5. Không áp dụng / đang chặn

| Mục | NOT_APPLICABLE / BLOCKED | Lý do / chờ ai |
|---|---|---|
