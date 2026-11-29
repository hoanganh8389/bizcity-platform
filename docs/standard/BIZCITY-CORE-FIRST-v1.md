# `bizcity_core_first@1` — Lõi trước: bánh xe đóng góp app → lõi

<!-- [2026-11-29 01:19 AM Johnny Chu - Chu Hoàng Anh] STD-CORE-FIRST — chủ (2026-11-29): "khi developer tối ưu Open Kế Toán, Open Cake, Open Kiot thì đồng thời làm cho Core tốt hơn; ứng dụng tiếp theo hưởng toàn bộ thành quả — bổ sung luật này vào AGENTS.md của mọi repo Bizcity và đưa vào bộ kiểm chuẩn cấp hệ". Đặc tả gốc: open-core PHASE-005 · 95 (YC-P5-15, Q-P5-14 chốt). -->

> **Phiên bản:** 1.0.0 · 2026-11-29 · **Trạng thái:** Chấp nhận — chủ chốt 2026-11-29
> **Bộ kiểm:** `tools/standard-check.mjs --repo <thư mục>` — **SC-STD-4**
> **Mẫu:** [khối AGENTS](../../templates/loi-truoc/AGENTS-khoi.md) · [mẫu PR](../../templates/loi-truoc/pull_request_template.md)
> **Liên quan:** [APP-SKELETON](BIZCITY-APP-SKELETON-v1.md) · [MODULE](BIZCITY-MODULE-v1.md) · [RELEASE](BIZCITY-RELEASE-v1.md) · open-core [PHASE-005 · 95](https://github.com/hoanganh8389/open-core/blob/main/docs/phases/PHASE-005-KHUNG-UNG-DUNG-KHAI-BAO/95-BANH-XE-DONG-GOP.md)

## 0. Một câu

**Thứ phổ thông viết ở app phải được hỏi "lõi có chưa?" trước khi viết, được dò ra nếu lỡ viết, được rút lên lõi bằng đường ngắn, rồi app xoá bản riêng — để open-core ngày càng hoàn thiện và app sau viết ít hơn.**

## 1. Vòng bốn bước

| Bước | Ai | Bắt buộc | Công cụ |
|---|---|---|---|
| ① App phát triển | dev / agent ở repo app | tra lõi trước khi viết thứ phổ thông; chọn đúng một đường **A / B / C** và ghi ô "Lõi hay app?" trong PR | `bizcity doctor --tim` (open-core S005-BX-2) · mẫu PR |
| ② Phát hiện năng lực chung | open-core | dò ứng viên đã đánh dấu + mã trùng ≥ 2 app, xếp điểm | `open-core/tools/ung-vien-loi.mjs` (S005-BX-1) |
| ③ Rút lên lõi | open-core (lane theo LANES) | PR khuôn "rút": tệp gốc, bỏ chuỗi nghiệp vụ, test chạy thật, CHANGELOG ghi app nguồn; duyệt ≤ 1 ngày làm việc (nhãn `rut-len-loi`) | `bizcity dev link-core` (core-dev chỉ ở máy dev; CI dùng tgz ghim) · `ma-tran-app.mjs` |
| ④ App dùng lại | repo app | lên bản lõi kế tiếp, đổi sang API lõi, **xoá** bản riêng / `core-candidate` | codemod `open-core/tools/doi-nguon/<app>-<bản>.mjs` |

**Ba đường ở bước ①:**
- **A — vào lõi:** ≥ 2 app cần, hoặc hạ tầng chung (R-PLAT-3).
- **B — ứng viên lõi:** mới một app cần nhưng phổ thông ⇒ `src/core-candidate/` + dấu `@bizcity-core-candidate`, không chuỗi nghiệp vụ cứng (R-PLAT-1).
- **C — nghiệp vụ:** chỉ app đó có nghĩa.

App PHP / WordPress: "lõi" = hợp đồng + vector ở repo này và PHP SDK chung; cùng bốn bước.

## 2. Luật

- **R-CORE-10 (Lõi trước)** — mã luật định nghĩa ở open-core; **khối và mẫu PR không ghi mã này** (repo khác có bộ kiểm "mã luật phải có định nghĩa tại chỗ", vd SC-CON-5 của open-ketoan), chỉ ghi tên "Lõi trước" + chuẩn này: mọi repo app Bizcity có **khối "Lõi trước"** trong `AGENTS.md` (hoặc `CLAUDE.md`), chép nguyên văn từ [mẫu](../../templates/loi-truoc/AGENTS-khoi.md), giữ dấu `<!-- bizcity:loi-truoc@1 -->`.
- **Mẫu PR** của repo app có ô **"Lõi hay app?"** (chép từ [mẫu PR](../../templates/loi-truoc/pull_request_template.md)).
- **Bắt buộc ở mức "phải hỏi"** (Q-P5-14): PR thêm thứ phổ thông mà không trả lời ô "Lõi hay app?" ⇒ người duyệt trả lại. Không chặn bằng máy ở bản 1.0.
- **Có điểm:** scoreboard của open-core có mục "Đóng góp lõi" theo app (số thứ đã rút, số dòng app đã xoá, số ứng viên chờ); ghi chú phát hành lõi có mục "Đến từ app".

## 3. Kiểm — SC-STD-4

| Kiểm | Mức |
|---|---|
| `AGENTS.md` hoặc `CLAUDE.md` có dấu `bizcity:loi-truoc@1` | **cảnh báo**; thiếu ⇒ repo **không lên được mức S1** |
| `.github/pull_request_template.md` có ô "Lõi hay app?" | cảnh báo |

Bản 1.1 dự kiến nâng thiếu khối thành **chặn** khi mọi repo đang hoạt động đã có khối.
