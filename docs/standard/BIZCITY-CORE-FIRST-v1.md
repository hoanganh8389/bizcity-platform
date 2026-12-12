# `bizcity_core_first@1` — Lõi trước: bánh xe đóng góp app → lõi

<!-- [2026-11-29 01:19 AM Johnny Chu - Chu Hoàng Anh] STD-CORE-FIRST — chủ (2026-11-29): "khi developer tối ưu Open Kế Toán, Open Cake, Open Kiot thì đồng thời làm cho Core tốt hơn; ứng dụng tiếp theo hưởng toàn bộ thành quả — bổ sung luật này vào AGENTS.md của mọi repo Bizcity và đưa vào bộ kiểm chuẩn cấp hệ". Đặc tả gốc: open-core PHASE-005 · 95 (YC-P5-15, Q-P5-14 chốt). -->

<!-- [2026-12-06 08:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01 — 1.1.0, chủ chốt Q-CLL-4 (2026-12-06): đường A theo LDT §16.2.1 (năng lực ≥ 2 app, bất biến được nhận qua ADR bảy câu); ghi rõ công cụ bước ① ② chưa có; mỗi bước để lại bản ghi theo bizcity_capability_learning@1; open-core = open-silk. -->
<!-- [2026-12-06 09:10 PM Johnny Chu - Chu Hoàng Anh] CLL-03 — 1.2.0, chủ chốt giữ dấu @1 (2026-12-06): khối AGENTS + mẫu PR thêm phần sổ học năng lực; SC-STD-4 thêm hai cảnh báo "bản cũ", không đổi cách tính mức S. -->

> **Phiên bản:** 1.3.1 · 2026-12-12 (thêm §0b làm rõ phạm vi, không đổi luật) <!-- [2026-12-12 10:19 PM Johnny Chu - Chu Hoàng Anh] CORE-FIRST-PHAM-VI --> · **Trạng thái:** Chấp nhận — chủ chốt 2026-11-29; 1.1 chủ chốt Q-CLL-4 2026-12-06; 1.2 chủ chốt giữ dấu `@1` 2026-12-06; 1.3 công cụ bước ① ② đã có (open-silk #428), khối AGENTS trỏ công cụ thật <!-- [2026-12-06 09:19 PM Johnny Chu - Chu Hoàng Anh] CLL-06 -->
> **Bộ kiểm:** `tools/standard-check.mjs --repo <thư mục>` — **SC-STD-4**
> **Ghi bản ghi:** [`bizcity_capability_learning@1`](BIZCITY-CAPABILITY-LEARNING-v1.md) (1.0.0 <!-- [2026-12-06 10:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01c -->) · **Tên repo:** "open-core" trong chuẩn này = repo **open-silk** (cùng remote, đổi tên)
> **Mẫu:** [khối AGENTS](../../templates/loi-truoc/AGENTS-khoi.md) · [mẫu PR](../../templates/loi-truoc/pull_request_template.md)
> **Liên quan:** [APP-SKELETON](BIZCITY-APP-SKELETON-v1.md) · [MODULE](BIZCITY-MODULE-v1.md) · [RELEASE](BIZCITY-RELEASE-v1.md) · open-core [PHASE-005 · 95](https://github.com/hoanganh8389/open-core/blob/main/docs/phases/PHASE-005-KHUNG-UNG-DUNG-KHAI-BAO/95-BANH-XE-DONG-GOP.md)

## 0. Một câu

**Thứ phổ thông viết ở app phải được hỏi "lõi có chưa?" trước khi viết, được dò ra nếu lỡ viết, được rút lên lõi bằng đường ngắn, rồi app xoá bản riêng — để open-core ngày càng hoàn thiện và app sau viết ít hơn.**

## 0b. Phạm vi: sau khi đã chọn xây trên OpenSilk <!-- [2026-12-12 10:19 PM Johnny Chu - Chu Hoàng Anh] CORE-FIRST-PHAM-VI -->

Hai quyết định khác nhau, theo thứ tự:

| Quyết định | Câu hỏi | Ai trả lời |
|---|---|---|
| **Chọn giải pháp** (Value First) | Việc này cần gì là đủ: không viết mã, công cụ sẵn có, cấu hình ứng dụng sẵn có, dùng lại một hàm, framework, hay viết mới? | skill [AgentLess](https://github.com/hoanganh8389/agentless-skill), hoặc người làm tự quyết khi đường đi đã rõ |
| **Xây trên lõi** (Core First, chuẩn này) | Đã xây app trên OpenSilk thì thứ phổ thông lấy từ lõi hay viết ở app? | vòng bốn bước dưới đây |

- Chuẩn này **không** bắt một công cụ nhỏ, một trang HTML hay một phép tính phải dùng OpenSilk. Không dùng framework là đáp án hợp lệ.
- Repo đã chạy trên lõi open-silk thì không đổi gì: mọi luật ở §2 giữ nguyên.
- Việc chạm tiền, dữ liệu cá nhân, quyền truy cập hoặc chứng từ phải có bảo vệ tương ứng ngay từ đầu, chọn đường nào cũng vậy.

## 1. Vòng bốn bước

| Bước | Ai | Bắt buộc | Công cụ |
|---|---|---|---|
| ① App phát triển | dev / agent ở repo app | tra lõi trước khi viết thứ phổ thông; chọn đúng một đường **A / B / C** và ghi ô "Lõi hay app?" trong PR | `open-silk/tools/tim-loi.mjs` (S005-BX-2 phần tra, open-silk #428; `bizcity doctor --tim` gói lại khi có CLI lõi — S005-ML-3, ADR-0014) · `core.meta.registry` khi app đang chạy · mẫu PR <!-- [2026-12-06 09:19 PM Johnny Chu - Chu Hoàng Anh] CLL-06 --> |
| ② Phát hiện năng lực chung | open-core | dò ứng viên đã đánh dấu + mã trùng ≥ 2 app, xếp điểm | `open-silk/tools/ung-vien-loi.mjs` (S005-BX-1, open-silk #428; bảng `docs/scoreboard/UNG-VIEN-LOI.md`) + quan sát CLL do người / agent ghi <!-- [2026-12-06 09:19 PM Johnny Chu - Chu Hoàng Anh] CLL-06 --> |
| ③ Rút lên lõi | open-core (lane theo LANES) | PR khuôn "rút": tệp gốc, bỏ chuỗi nghiệp vụ, test chạy thật, CHANGELOG ghi app nguồn; duyệt ≤ 1 ngày làm việc (nhãn `rut-len-loi`) | `bizcity dev link-core` (core-dev chỉ ở máy dev; CI dùng tgz ghim) · `ma-tran-app.mjs` |
| ④ App dùng lại | repo app | lên bản lõi kế tiếp, đổi sang API lõi, **xoá** bản riêng / `core-candidate` | codemod `open-core/tools/doi-nguon/<app>-<bản>.mjs` |

**Ba đường ở bước ①:**
- **A — vào lõi:** *năng lực* mới khi ≥ 2 app cần, hoặc hạ tầng chung (R-PLAT-3); *bất biến / enforcement* trong vùng tin cậy khi có ADR trả lời đủ bảy câu [LDT §3.1](../canon/LEAN-DUAL-TRUST-CANON.md), dù mới một app phát hiện (LDT §16.2.1). A là **đề xuất**, không phải phê duyệt: chỉ vào lõi sau Core Admission.
- **B — ứng viên lõi:** mới một app cần nhưng phổ thông ⇒ `src/core-candidate/` + dấu `@bizcity-core-candidate`, không chuỗi nghiệp vụ cứng (R-PLAT-1).
- **C — nghiệp vụ:** chỉ app đó có nghĩa.

App PHP / WordPress: "lõi" = hợp đồng + vector ở repo này và PHP SDK chung; cùng bốn bước.

## 1b. Mỗi bước để lại bản ghi (1.1)

| Bước | Bản ghi theo [`bizcity_capability_learning@1`](BIZCITY-CAPABILITY-LEARNING-v1.md) |
|---|---|
| ① | mảnh `capability_learning` trong biên nhận work item: đã tra gì, đường A / B / C, `core_change`; gặp tín hiệu học ⇒ thêm một quan sát |
| ② | repo này gom quan sát thành ca, phân loại CAP-1…8 |
| ③ | PR lõi trỏ ca có quyết định `approved` (+ ADR khi đổi kernel / hợp đồng) |
| ④ | ca lên `reused` khi app độc lập khác dùng có bằng chứng; app ghi bản trùng đã xoá vào `cleanup` |

Bảng A / B / C ↔ CAP-1…8: chuẩn CLL §4. Bản ghi CLL chỉ áp cho repo dùng lõi open-silk (CLL §1, Q-CLL-6); app PHP / WordPress vẫn theo bốn bước ở §1 nhưng không ghi CLL. <!-- [2026-12-06 08:30 PM Johnny Chu - Chu Hoàng Anh] CLL-01b — làm rõ phạm vi CLL, không đổi luật Core First --> Khối AGENTS và mẫu PR cập nhật theo ở gói CLL-03; tới lúc đó khối `@1` hiện hành vẫn hợp lệ.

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
| mẫu PR có các dòng CLL (dòng "CLL (quan sát / ca)") — 1.2 | cảnh báo "mẫu PR bản cũ"; **không** ảnh hưởng mức S |
| khối có dấu `@1` là bản từ 1.2 (có phần "sổ học năng lực") — 1.2 | cảnh báo "khối bản cũ"; **không** ảnh hưởng mức S |

**Giữ dấu `@1` (chủ chốt 2026-12-06):** bản 1.2 chỉ thêm phần ghi lại vào khối và mẫu PR, không đổi luật, nên dấu vẫn là `bizcity:loi-truoc@1`; repo chưa chép lại giữ nguyên mức S, chỉ thấy hai cảnh báo cho tới khi chép (đã thử trên `main` của open-ketoan, open-cake, open-kiot, open-silk: mức không đổi; chép xong thì hết cảnh báo). Chép vào từng repo app là việc của repo đó, theo luật nhận việc của repo (PHASE-004 CLL-06).

Bản 1.1 và 1.2 chưa đổi mức chặn. Nâng thiếu khối thành **chặn** để bản sau, khi mọi repo đang hoạt động đã có khối (kiểm kê CLL-00 2026-12-06: open-ketoan, open-cake, open-kiot, open-silk đều đã có khối và ô PR).
