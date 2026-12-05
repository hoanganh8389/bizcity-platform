# Chuẩn tái sử dụng năng lực — một chức năng viết một lần, dùng ở mọi cửa

<!-- [2026-11-24 03:04 PM Johnny Chu - Chu Hoàng Anh] CANON-REUSE — chủ (2026-11-24): "chuẩn hoá contract, năng lực một function, module tối ưu gọn được dùng thành chuẩn hoá để đỡ phải làm đi làm lại; tính reuse cao". Gốc: open-ketoan bizcity_action@1, bizcity_module@1, bizcity_library@1, REUSE-MAP, bậc thang mở rộng (AGENTS.md), VERSIONING §5. -->

> <!-- [2026-12-05 03:14 PM Johnny Chu - Chu Hoàng Anh] CANON-HOME-2 — dời từ open-hub về bizcity-platform docs/canon (chủ chốt 2026-12-05); nội dung không đổi -->
> **Phiên bản:** 1.0.0-draft · 2026-11-24 · **Thuộc:** bộ canon Bizcity — bizcity-platform `docs/canon/` (R-CANON-14)

## 1. Bốn đơn vị tái sử dụng

| Đơn vị | Là gì | Định danh | Hợp đồng gốc |
|---|---|---|---|
| **Năng lực** (capability) | một điều hệ **làm được**, công bố cho app / module / agent dựa vào | `<nhóm>.<tên>` (vd `cake.contact.resolve`, `ledger.intake`), `status available|planned|deprecated`, `since` | `bizcity-standard.json` · `GET /api/v1/system/capabilities` |
| **Action** | **một chức năng** chạy được: input → kiểm → ghi → output | `<app>.<thực thể>.<việc>` (vd `cake.message.send`) | `bizcity_action@1` (`defineAction`) |
| **Module** | gói nghiệp vụ cài / gỡ được, gồm action + bảng riêng + màn | `modules/<key>/bizcity.module.json` | `bizcity_module@1` |
| **Thư viện** | dữ liệu tham chiếu dùng chung, phát hành theo repo (luật kiểm, ngày lễ, sườn nghiệp vụ, mẫu) | `<miền>.<tên>` | `bizcity_library@1` |

Thêm hai đơn vị giao diện: **thành phần ui-kit** (`@bizcity/ui-kit`) và **khuôn màn** (§4).

## 2. Một action ⇒ bốn cửa tự có

```ts
// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
export const sendMessage = defineAction({
  id: 'cake.message.send',
  input: SendMessageInput,          // zod, ở packages/contracts — web và api dùng chung
  output: SendMessageResult,
  permission: 'cake:inbox-lap', risk: 'medium',
  idempotent: true,                 // bắt buộc Idempotency-Key
  emits: ['bizcity.cake.message.requested'],
  expose: { rest: 'POST /api/v1/messages', mcp: { ai: 'propose' }, ui: true },
  async run(ctx, input) { /* gọi care-kernel, không gọi HTTP, không gọi module khác trực tiếp */ },
});
```

| Cửa | Tự sinh từ action | Không được viết tay |
|---|---|---|
| **REST** | route Fastify + zod + `requirePermission` + phong bì + `Idempotency-Key` + `meta.receipt` | handler gọi DB thẳng |
| **MCP** | tool `cake_message_send` (mô tả tiếng Việt, `read|propose`, `confirm_token` cho ghi) | tool tự viết lặp logic |
| **React** | `useAction('cake.message.send')` (react-query mutation, kiểu từ zod, lỗi `ApiError`) | `fetch` tay, kiểu tay |
| **Sự kiện / kịch bản** | sự kiện `emits` vào outbox; Twin Brain / Automation thấy action trong danh mục | gọi chéo ngoài danh mục |

Bằng chứng, quyền, idempotency, trace, metric `bizcity_actions_total` đều **có sẵn** khi đi qua `runAction`.

## 3. Bậc thang tái sử dụng — chọn bậc thấp nhất

| Bậc | Trước khi viết mới, hỏi | Đặt ở |
|---|---|---|
| 0 | **Đã có năng lực / action làm việc này chưa?** Tra `/system/capabilities`, `REUSE-MAP`, danh mục action | — gọi `ctx.actions.call(id)` |
| 1 | Chỉ khác **tham số**? | `options` / `bizcity_settings@1` (khoá registry) |
| 2 | Chỉ là **dữ liệu tham chiếu chung**? | thư viện `bizcity_library@1` |
| 3 | Chỉ là **vài trường thêm / một loại bản ghi nhỏ**? | lớp mềm: `entity_meta`, `record_types` ([chuẩn dữ liệu](CHUAN-DU-LIEU-TRUC-VA-LOP-MEM.md)) — có màn CRUD tự sinh |
| 4 | Là **nghiệp vụ riêng** cài / gỡ được? | module `modules/<key>/` |
| 5 | Cần **năng lực lõi mới**? | đề xuất năng lực (issue → ADR → `bizcity-standard.json`) — **chỉ nhận khi ≥ 2 app / module cần** (R-KER-8) |
| 6 | Cần **dùng chung giữa nhiều app** (Kế Toán, Cake, POS)? | gói chung `@bizcity/*` (platform, contracts, module-sdk, ui-kit, cli, conformance) ở repo gói chung — [kế hoạch tách](KE-HOACH-GOI-CHUNG-BIZCITY-PLATFORM.md); bản đầu làm ở một app rồi thăng khi app thứ hai cần (R-PLAT-3) |

**R-REUSE-1.** PR thêm action / bảng / thành phần mới phải ghi "đã tra bậc 0–3, không dùng được vì …".
**R-REUSE-2.** Hai chỗ cùng làm một việc ⇒ gộp về một action, chỗ kia gọi `ctx.actions.call`. Phát hiện lần hai ⇒ thành luật (R-REV-10).
**R-REUSE-3.** Module không import module khác; dùng nhau **chỉ qua action** (`ctx.actions.call`) hoặc sự kiện (R-BOUND-1).
**R-REUSE-4.** Logic thuần (tính, kiểm, định dạng) nằm trong hàm thuần không phụ thuộc DB / HTTP, test được riêng (mẫu `modules/mua-hang/domain` của open-ketoan).
**R-REUSE-5.** Schema zod sống **một chỗ** (`packages/contracts`) — API, web, MCP, fixture hợp đồng cùng dùng.

## 4. Khuôn màn React (tái sử dụng giao diện)

| Khuôn | Dùng cho | Sinh từ |
|---|---|---|
| `ListScreen` | bảng + lọc theo URL + chọn nhiều + hành động hàng loạt + phân trang | khai báo cột + action liệt kê |
| `DetailScreen` | hồ sơ + tab + dòng thời gian | action đọc + action dòng thời gian |
| `FormSheet` | tạo / sửa trong sheet, lỗi trong sheet, xác nhận R2 | zod input của action (trường tự sinh, ghi đè được) |
| `BoardScreen` | Kanban theo trạng thái | action liệt kê + action đổi trạng thái |
| `RecordTypeScreen` | **màn CRUD tự sinh** cho một `record_type` lớp mềm (≈ màn quản trị của custom post type WordPress) | schema của `record_type` |

Mọi khuôn có sẵn 4 trạng thái, quyền (`useCan`), lỗi chuẩn, URL là nguồn vị trí. Màn mới **bắt đầu từ khuôn**; chỉ viết thành phần riêng khi khuôn không đủ (ghi lý do).

## 5. Hợp đồng — tái sử dụng giữa repo

- Mọi app dùng chung **bộ hợp đồng nền** của open-ketoan (`bizcity_api`, `errors`, `event`, `evidence`, `authorization`, `settings`, `module`, `data`, `action`, `mcp`, `findings`, `library`) — không app nào đặt phong bì, mã lỗi, khuôn sự kiện riêng.
- Hợp đồng nghiệp vụ mới (`bizcity_touch@1`, `bizcity_contact@1`…) chỉ khi bộ nền không diễn tả được; đặt tên `bizcity_<x>@MAJOR`, đăng ký trong canon (bảng hợp đồng [canon §6](BIZCITY-OPEN-CANON-v1.md)).
- Một chức năng cần cho nhiều app (vd tra khách, cấp site, kiểm khoá) **có một chủ** và một hợp đồng; app khác gọi, không chép.

## 6. Kiểm

| Mã | Kiểm |
|---|---|
| SC-REUSE-1 | mọi route ghi đi qua `runAction` (không handler ghi tay) |
| SC-REUSE-2 | mọi tool MCP sinh từ action (không tool tự viết) |
| SC-REUSE-3 | web không gọi `fetch` ngoài client chung |
| SC-REUSE-4 | không hai action cùng `expose.rest` path; không hai schema zod cùng tên ở hai gói |
| SC-REUSE-5 | không import chéo module (H-CROSS-MODULE) |
| SC-REUSE-6 | `bizcity-standard.json` có mọi năng lực mà module `requires` |
