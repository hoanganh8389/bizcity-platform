# `bizcity_users@1` — Người dùng, user meta, vai, phân quyền, cài đặt

<!-- [2026-11-24 11:48 PM Johnny Chu - Chu Hoàng Anh] STD-1 — trụ cột T3. Chủ chỉ đạo 2026-11-24: "tuân thủ SSO, nhưng open-cake, open-ketoan… tương lai vẫn chủ động tạo user, có chuẩn user-role, matrix setting". Rút từ open-ketoan PHASE-028 (bizcity_authorization@1, core/authz) và open-cake PHASE-004 S004-7 (ba lớp phân quyền). -->
<!-- [2026-12-04 09:14 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2 — 1.2.0: mở rộng chuẩn trước (open-silk PHASE-003 · 50, Q-U-14): luồng đăng nhập / phiên / mời / đặt lại / tự đăng ký, quản trị người dùng và vai thành bộ action chuẩn core.auth.* · core.users.* · core.roles.* (§10–§17), lý do AUTH_* ở bizcity_errors@1 1.3.0, schema + vector thuật toán, SC-USER-8…11. Nội dung 1.1.0 giữ nguyên. -->
<!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 — 1.2.1: vá theo chủ chốt 2026-12-05 sau khi lõi hiện thực 1.2.0: id xác nhận đăng ký = core.auth.signup.verify, bảng user_meta_values, bộ hãm dò mật khẩu change-password.user / stepup.user (R-USER-36), che tham số token ở log, cơ chế thời kỳ chuyển §16.5, §16.7 core.apikeys.* (R-USER-37…38). -->
<!-- [2026-11-25 10:34 AM Johnny Chu - Chu Hoàng Anh] USERS-1 — 1.1.0: chủ chỉ đạo 2026-11-25 "SSO để sau; open-ketoan, open-cake và các app tương lai cần một khuôn chung về user, user meta, user role, phân quyền theo thiết kế và kiểm chuẩn của bizcity-platform; sau này nối được". Viết lại thành khuôn dữ liệu + khai báo máy đọc (bizcity.authz.json) + bộ kiểm tools/users-check.mjs; SSO chuyển xuống §8 "nối sau". -->

<!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 — 1.3.0: chủ duyệt 2026-12-28 theo Q-USER-4 ("xem lại nếu đo thấy bị đăng xuất oan"): vé làm mới vừa được thay còn đổi được MỘT vé truy cập trong 30 giây; làm mới ở một cửa sổ không cắt cửa sổ khác; đăng xuất là cả họ phiên (§10.2, §11, §15.3, R-USER-39…40). -->

> **Phiên bản:** 1.3.0 · 2026-12-28 (khoảng cho phép 30 giây khi nhiều cửa sổ cùng làm mới — minor; hiện thực 1.2.1 vẫn đúng hình dữ liệu, đổi cách xử lý vé vừa xoay) <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 --> · 1.2.1 · 2026-12-05 (vá 1.2.0 theo chủ chốt — patch; thêm §16.7 `core.apikeys.*`, bộ hãm dò mật khẩu, cơ chế thời kỳ chuyển) <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> · 1.2.0 · 2026-12-04 (luồng đăng nhập, phiên, mời, đặt lại, quản trị người dùng / vai là action của lõi — minor, chỉ thêm) <!-- [2026-12-04 09:14 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2 --> · 1.1.0 · 2026-11-25 · **Trạng thái:** **Chấp nhận** — chủ dự án duyệt 2026-11-25; 1.2.0 theo thiết kế chủ duyệt 2026-12-04 (PR chờ chủ duyệt) <!-- [2026-11-25 10:30 AM Johnny Chu - Chu Hoàng Anh] STD-4 — chủ duyệt 2026-11-25 -->
> **Bản mẫu:** `@bizcity/platform` (`db/migrations/0001_platform_nen_tang.sql`, `core/auth.ts`, `core/roles.ts`, `core/authz/`, `core/authz-manifest.ts`); open-cake `apps/api/src/auth/` + `db/migrations/0103_flex.sql` (user meta).
> **Máy đọc:** `schema/users/authz-manifest.schema.json` · `schema/users/auth.schema.json` (1.2.0) · vector thuật toán `schema/users/vectors/auth-algorithms.vectors.json` + bản tham chiếu `tools/lib/users-auth.mjs` · **Kiểm:** `node tools/users-check.mjs --self-test`.
> **Thay đổi từ 1.2.1** <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 -->: (1) §11: vé vừa được thay dùng lại trong 30 giây ⇒ đúng một vé truy cập ngắn, không vé làm mới, không phiên mới, không chạm cookie (R-USER-39); sau đó vẫn thu hồi cả họ; (2) R-USER-19: phiên đã được **thay** còn hợp lệ cho vé truy cập của nó khi họ phiên còn sống; (3) R-USER-21: đăng xuất / thu hồi một phiên là cả họ, xếp hàng với làm mới (R-USER-40); (4) `POLICY.refreshGraceSeconds`, `refreshDecision` thêm `rotatedAgoSec`, `familyLive`, kết quả `access_only`; 9 ca cũ giữ nguyên, thêm 10 ca, 3 đột biến. `LoginResult` không đổi.
> **Thay đổi từ 1.2.0** <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 -->: (1) id xác nhận đăng ký chốt `core.auth.signup.verify` ở `/auth/signup/verify` (§12, Q-USER-10 đóng); (2) bảng user meta tên thật `user_meta_values` (§1); (3) hai bộ hãm dò mật khẩu `change-password.user`, `stepup.user` — 5 lần sai ⇒ khoá 15 phút, số dùng chung tạm khoá đăng nhập, R-USER-36 (§14.2, §15.2, vector `guess`); (4) R-USER-30 thêm: che tham số `token` / mã một lần / mật khẩu / vé làm mới khỏi log yêu cầu, `GET /auth/invite?token=` giữ GET; (5) §16.5 ghi cơ chế thời kỳ chuyển của quyền `users:read`, `roles:read`, `roles:write`; (6) §16.7 `core.apikeys.*` (R-USER-37…38); (7) làm rõ `change-password` và quên / nhận lời mời / đăng ký / đặt lại cùng đọc `bizcity.auth.password_min_length`, `bizcity.auth.lockout_threshold` chỉ siết trong 3…5 (schema không đổi). Không đổi vector cũ.
> **Đi cùng:** `bizcity_authorization@1` (open-ketoan `docs/contracts/BIZCITY-AUTHORIZATION-v1.md`, bộ tính quyền) · canon §9.

## 0. Một câu

**App nào cũng tự quản người dùng của mình theo cùng một khuôn — cùng bảng, cùng cách đặt tên quyền, cùng ba lớp vai, cùng màn hình — và khai khuôn đó ra một tệp để bộ kiểm chung đọc được; nối SSO với Hub là việc thêm vào sau, không phải dựng lại.**

## 1. Khuôn dữ liệu (bảng)

Mọi bảng dưới đây **thuộc `@bizcity/platform`**; app không tạo bảng người dùng, vai, quyền của riêng mình (R-USER-2). Mọi bảng có `tenant_id` + RLS FORCE.

| Bảng | Giữ | Luật chính |
|---|---|---|
| `users` | `id, tenant_id, email, full_name, password_hash, role, is_active, session_version, last_login_at, created_at` (+ `external_sub` khi nối SSO, §8) | không xoá, chỉ `is_active = false` (R-USER-4); `role` = vai chính |
| `user_meta_values` <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> | `tenant_id, user_id, key, value jsonb, updated_at, updated_by`; khoá chính `(tenant_id, user_id, key)` | ≈ `wp_usermeta`: **tuỳ chọn cá nhân** (bộ lọc đã lưu, cột đang hiện, ngôn ngữ). Khoá phải khai (§3). Không chứa quyền, vai, tiền, trạng thái, bí mật (R-USER-16) |
| `user_role_assignments` | người × vai (hệ thống **hoặc** vai riêng) × phạm vi (`tenant · branch · warehouse · org_unit`) × mục đích (`operate · approve · report · export`) × thời hạn; lý do, người cấp, người thu hồi | chỉ thêm và thu hồi, không sửa lịch sử |
| `tenant_roles` | vai riêng của đơn vị: `code, label, kind (job · privilege · restriction), base_role, is_active, version` | không bao giờ là `owner`; không xoá, chỉ ngừng dùng |
| `tenant_role_rules` | luật của vai riêng: `permission, effect (allow · deny)`; gỡ luật ghi người gỡ và lý do | `allow` phải đúng tên quyền (không `*`); `deny` được dùng `*` |
| `api_keys` | khoá máy ↔ app: băm, tiền tố, phạm vi, một đơn vị | không bao giờ mang quyền rủi ro cao |
| `setting_values` | giá trị cài đặt theo khoá `bizcity.<…>`, phạm vi (`tenant · accounting_unit · branch · user`), phiên bản, lý do | khoá phải khai (§3) |
| `tenants.authz_version` | phiên bản phân quyền của đơn vị | tăng mỗi lần đổi vai riêng / luật ⇒ đệm quyền mất hiệu lực |

1.2.1: tên bảng của lõi là **`user_meta_values`** (migration 0017; trước đó chuẩn ghi `user_meta`, tên ở open-cake `0103_flex.sql` — hiện thực cũ của app có thể còn tên đó cho tới khi chuyển sang lõi). Hình bảng giữ như trên; khoá khai ở `bizcity.authz.json` vẫn là mảng `user_meta` (đó là tên khoá tệp, không phải tên bảng). App mới cần user meta trước P7 thì chép đúng hình này.

| Luật | Nội dung | Nguồn |
|---|---|---|
| R-USER-1 | App **tự đứng được không cần Hub**: có đăng nhập cục bộ và màn quản lý người dùng | chủ chỉ đạo 2026-11-24 |
| R-USER-2 | Người dùng / vai / quyền / khoá API dùng bảng của nền; app không tạo bảng trùng vai trò | mới — kiểm SC-USER-5 |
| R-USER-3 | Mỗi đơn vị một tập người dùng (`tenant_id`); một người làm ở hai đơn vị = hai dòng, nối bằng email (sau này bằng `sub`) | nền |
| R-USER-4 | Không xoá người dùng; chủ cuối cùng không gỡ được; không tự sửa vai mình; không cấp quyền mình không có | canon §9, R-CAKE-AUTHZ-5, ECP-13 |
| R-USER-5 | Khoá người dùng / đổi vai chính ⇒ `session_version++` (phiên cũ hết ngay); đổi vai riêng / luật ⇒ `authz_version++` | canon §9 |
| R-USER-6 | Phiên là của app: JWT `{sub, tid, sid?, role, name, sv, perms?}`; `sid` bắt buộc khi `SITE_MODE=multi`. 1.2.0 thêm claim `ssn` (id phiên) và vé làm mới — §10.2, §11 | canon §9, R-SITE-4 |

## 2. Ba lớp phân quyền

```text
Lớp 1  Sổ quyền trong mã      <module>:<chức-năng>-<động-từ>  + rủi ro (low · high)
        └ sinh từ khai báo action (permission + risk); đăng ký lúc khởi động: registerModulePermissions
Lớp 2  Vai hệ thống            owner (nền, mọi quyền) + vai của app: registerRoles('<app>', [...])
        └ đổi chỉ bằng PR; phạm vi khoá API: registerApiScopes
Lớp 3  Vai riêng của đơn vị    tenant_roles (kế thừa một vai gốc) + tenant_role_rules (allow / deny)
        └ quản trị đơn vị sửa trên màn "Vai & quyền"
```

**Quyền hiệu lực** = quyền của vai chính ∪ vai phụ ∪ (vai riêng: gốc + allow) − deny. **Từ chối luôn thắng**; `*` không bao giờ phủ quyền `risk: high`; khoá API và AI không bao giờ nhận quyền `risk: high`; vai quản trị (`owner`) không bị `deny` khoá khỏi quản trị.

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-7 | Tên quyền `<module>:<chức-năng>-<động-từ>`, chữ thường, **tiếng Việt không dấu**. Động từ của thao tác màn: `xem, lap, sua, xoa, huy, duyet, bo-duyet, xuat, nhap, in, khoa, mo, gop, gia`; động từ nghiệp vụ khác được (`luu, tinh, ghi-so`…). Không trộn tiếng Anh (`sell, cancel, use`). Quyền nền giữ tên riêng (`users:write`, `settings:write`, `reports:read`) | SC-USER-4 |
| R-USER-8 | Mỗi action đúng **một** quyền + một mức rủi ro; route nào cũng khai `requirePermission` hoặc `config.public` | STD-ACT-2, SC-API-3 |
| R-USER-9 | Gán vai theo phạm vi; quyền không cộng chéo phạm vi | `bizcity_authorization@1` |
| R-USER-10 | Mọi thay đổi vai, gán vai, khoá người dùng ghi một bản ghi bằng chứng | R-TEN-5 |
| R-USER-11 | Giao diện tắt nút kèm **lý do**; máy chủ kiểm lại; từ chối trả mã lý do (`AUTHZ-DENIED-BY-RULE`…) | R-WEB-7, R-BLOCK |
| R-USER-15 | Vai hệ thống của app chỉ trỏ quyền **có thật** (của app hoặc của nền); không khai lại `owner`; chỉ `owner` mang cờ quản trị | SC-USER-4 |

## 3. Khai báo máy đọc: `bizcity.authz.json`

Mỗi app đặt ở gốc repo một tệp `bizcity.authz.json` (`bizcity_authz_manifest@1`) mô tả lớp 1–2 và các khoá mềm. Bộ kiểm chung đọc tệp này, **không** phải chạy app.

```json
{
  "schema": "bizcity_authz_manifest@1",
  "app": "open-cake",
  "core_permissions": ["reports:read", "settings:write", "users:write", "…"],
  "permissions": [ { "key": "cake:contacts-gop", "label": "Gộp khách", "risk": "high", "module": "cake" } ],
  "roles":       [ { "key": "manager", "label": "Quản lý", "admin": false, "permissions": ["cake:contacts-gop", "users:write"] } ],
  "api_scopes":  { "cake:read": ["cake:contacts-xem"] },
  "user_meta":   [ { "key": "cake.inbox.filters", "label": "Bộ lọc đã lưu", "type": "json" } ],
  "settings":    [ { "key": "bizcity.cake.inbox.auto_assign", "label": "Tự chia hội thoại", "scopes": ["tenant"], "permission": "settings:write" } ]
}
```

| Luật | Nội dung |
|---|---|
| R-USER-13 | App Node **sinh** tệp này bằng `authzManifest('<id app>', { userMeta, settings })` của `@bizcity/platform` (`core/authz-manifest.ts`) sau khi đăng ký xong, ghi ra gốc repo, commit; selfcheck của app so tệp với sổ đang chạy (lệch ⇒ chặn). Plugin WordPress viết tay theo schema |
| R-USER-14 | `app` trong tệp = `id` trong `bizcity.app.json` |
| R-USER-16 | Khoá user meta và khoá cài đặt **phải khai**; khoá user meta không chứa các từ `price, amount, qty, tax, status, role, perm, permission, token, cookie, password, secret` |
| R-USER-17 | Khoá cài đặt dạng `bizcity.<app>.<…>`; mỗi khoá khai phạm vi được đặt và **quyền gác** (phải là quyền có thật); thứ tự ghi đè: hệ thống → site → đơn vị → chi nhánh → người dùng |

Bản đầy đủ của registry cài đặt (lớp, chủ, kiểu, mặc định, ảnh hưởng ghi sổ): mẫu open-ketoan `docs/contracts/bizcity-settings.registry.json` (R-MATRIX); `settings[]` ở đây là phần mọi app phải có.

## 4. Màn chuẩn (mọi app cùng bố cục)

| Màn | Có gì | Bản mẫu |
|---|---|---|
| Đăng nhập | email + mật khẩu; nút "Đăng nhập bằng tài khoản Bizcity" khi đã nối SSO (§8) | open-ketoan |
| Cài đặt › Nhân viên | danh sách, mời / tạo, khoá / mở, vai chính, vai phụ có phạm vi (chi nhánh, kho, tài khoản kênh) | open-cake PHASE-004 mockup "Nhân viên" |
| Cài đặt › Vai & quyền | **ma trận** vai × quyền nhóm theo module, cột rủi ro; vai riêng (kế thừa vai gốc, cho / cấm); "vì sao được / không được" | open-cake mockup "Vai & quyền"; open-ketoan PHASE-028 |
| Cài đặt › Khoá API | tạo (hiện một lần), phạm vi, thu hồi | open-ketoan |
| Hồ sơ cá nhân | đổi mật khẩu, tuỳ chọn cá nhân (user meta) | — |

Màn dựng theo [WEB](BIZCITY-WEB-v1.md) (model · view · controller); quyền đọc bằng `useCan`.

## 5. Mời và tạo người dùng tại app

1. Quản trị đơn vị (quyền `users:write`) tạo người dùng: email, tên, vai chính, phạm vi.
2. App sinh mật khẩu tạm **hoặc** gửi liên kết đặt mật khẩu; không đặt mật khẩu mặc định chung (R-CAKE-SSO-7, R-SEC-2).
3. Người dùng đăng nhập lần đầu ⇒ đổi mật khẩu; `last_login_at` ghi lại.
4. Mỗi bước ghi bằng chứng (R-USER-10).

Người dùng tạo tại app **không mang `sub`** cho tới lần SSO đầu có email khớp (Q-USER-2).

1.2.0: bốn bước trên thành action của lõi — bước 1–2 là `core.users.invite` (liên kết đặt mật khẩu) hoặc `core.users.create` (mật khẩu tạm do lõi sinh), bước 3 là `core.auth.invite.accept` / `core.auth.change-password`; thêm quên / đặt lại mật khẩu và tự đăng ký theo cài đặt (§10, §12, §16). <!-- [2026-12-04 09:14 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2 -->

## 6. Kiểm

| Mã | Lane | Kiểm | Công cụ |
|---|---|---|---|
| SC-USER-4 | HOUSE | `bizcity.authz.json` đúng schema; quyền đúng tiền tố module, không trùng quyền nền; vai trỏ quyền có thật, không khai lại `owner`; phạm vi khoá API không mang quyền rủi ro cao; khoá user meta không chứa từ cấm; cài đặt gác bằng quyền có thật; động từ tiếng Anh ⇒ cảnh báo | `tools/users-check.mjs --manifest` |
| SC-USER-5 | HOUSE | repo không tạo bảng `users`, `user_role_assignments`, `tenant_roles`, `tenant_role_rules`, `roles`, `permissions`, `api_keys` riêng (app Node: chặn; plugin: cảnh báo); có `bizcity.authz.json` | `tools/users-check.mjs --repo` |
| SC-USER-6 | — | vector schema + luật chéo (thử ngược: tắt luật ⇒ vector đỏ) | `tools/users-check.mjs` |
| SC-USER-7 | CONTRACT | `GET /api/v1/auth/me` trả `{user, permissions}` khớp ma trận; người dùng `is_active = false` bị 401 (1.2.0: cụ thể hoá ở §17) | đề xuất — thêm vào `spine-contract` |
| SC-USER-8…11 | — | route của lõi, schema đăng nhập, vector thuật toán, HTTP thật (1.2.0) — §17 | `tools/users-check.mjs` · đề xuất `spine-contract` |
| SC-USER-1..3 | CONTRACT | SSO (§8) | để sau |

## 7. Hiện trạng (đo 2026-11-25)

Tệp khai báo sinh từ sổ đăng ký thật của hai app (trên CSDL test mới, không sửa repo của app), rồi chạy `users-check`:

| App | Quyền module | Vai | User meta | Cài đặt | Kết quả SC-USER-4 |
|---|---|---|---|---|---|
| open-cake | 28 | 6 (manager, agent, marketer, viewer, auditor, developer) | 2 | 0 | **ĐẠT**, 0 cảnh báo |
| open-ketoan | 237 | 6 (chief_accountant, accountant, viewer, developer, auditor, staff) | 0 | 25 | **ĐẠT**, 5 cảnh báo: quyền tiếng Anh `pos:sell`, `pos:cancel`, `pos:return`, `pos:report`, `voucher:use` |

`--repo` trên 10 repo: 0 chặn. open-ketoan tạo bảng nền trong migration của mình vì nó là **nguồn gốc** của bảng nền — được miễn SC-USER-5 tới khi chuyển sang gói nền (P6). Chưa repo nào có `bizcity.authz.json` (11 cảnh báo).

| Việc | Repo | Ghi chú |
|---|---|---|
| sinh `bizcity.authz.json` + so trong selfcheck | open-ketoan, open-cake | cần đợt việc có giữ chỗ ở từng repo |
| đổi 5 quyền tiếng Anh sang khuôn R-USER-7 (giữ tên cũ làm `aliases` để không gãy vai đã gán) | open-ketoan (phần POS, voucher) | đợt việc riêng |
| đăng nhập mật khẩu cục bộ (R-USER-1) | open-cake | hiện chỉ SSO + `dev-login` |
| viết tay `bizcity.authz.json` | plugin WordPress (open-pos, open-crm…) | quyền của plugin = capability WordPress; khai để bộ kiểm thấy |

## 8. Nối SSO với Hub (để sau)

Khi bật: [`bizcity_identity@1`](BIZCITY-IDENTITY-v1.md). Khuôn ở trên **không đổi**; nối SSO chỉ thêm:

- cột `users.external_sub` (`wp:<id>`), khớp `sub` trước email, email đã gắn `sub` khác ⇒ từ chối (R-IDENT-1, open-ketoan migration 0183);
- route `GET / POST /api/v1/auth/wp-sso`;
- **R-USER-12 (Q-USER-1):** quyền của phiên SSO = ma trận cục bộ ∩ `perms` trong vé; vé không bao giờ nới quyền hay vượt `deny` (R-IDENT-4 1.1.0).

Đang có: open-ketoan (#626) và bridge phát vé (#35); open-cake có SSO nhưng `aud = cake` (phải là `open-cake`), chưa có `external_sub`, quyền trong vé thay ma trận — sửa khi bật lại việc SSO. Thử trên máy: [`tools/hub-local`](../../tools/hub-local/README.md).

| Mã | Lane | Kiểm (để sau) |
|---|---|---|
| SC-USER-1 | CONTRACT | vé có `aud` = id app ⇒ 200; `aud` lạ ⇒ 401 |
| SC-USER-2 | CONTRACT | sau SSO, người dùng mang `external_sub` đúng |
| SC-USER-3 | CONTRACT | luật `deny` của đơn vị vẫn chặn khi vào bằng vé có `perms` |

## 9. Phần 1.2.0 — đọc ở đâu <!-- [2026-12-04 09:14 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2 -->

| Cần | Mục |
|---|---|
| bộ action `core.auth.*`, vé truy cập `ssn`, cổng phải đổi mật khẩu | §10 |
| vé làm mới, xoay, thu hồi | §11 |
| mời, đặt lại mật khẩu, xác nhận đăng ký | §12 |
| số chính sách, mật khẩu | §13 |
| không lộ tài khoản, bộ hãm, tạm khoá, băm, xác thực lại | §14 |
| trạng thái suy ra, cột / bảng, vector thuật toán | §15 |
| `core.users.*`, `core.roles.*`, luật máy chủ, sự kiện, quyền nền mới + cơ chế chuyển, user meta `adminVisible`, `core.apikeys.*` | §16 (§16.5, §16.7) |
| route của lõi (SC-USER-8), thời kỳ chuyển, kiểm mới | §17 |
| câu hỏi mở | §18 |

## 10. Bộ action chuẩn của lõi — `core.auth.*` (1.2.0) <!-- [2026-12-04 09:14 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2 — chủ chỉ đạo 2026-12-04 "toàn bộ quản lý users, đăng nhập, đăng ký… dưới dạng action; core.auth.*, core.users.*, core.roles.*; không để open-cake, open-ketoan tự tạo"; thiết kế chủ DUYỆT 2026-12-04 (open-silk PHASE-003 · 50, Q-U-1…14 chốt theo đề xuất) -->

Từ 1.2.0, **luồng** trên các bảng §1 cũng là của nền. Lõi (`@bizcity/platform`) xuất ba bộ action theo [`bizcity_action@1`](BIZCITY-ACTION-v1.md): `AUTH_ACTIONS`, `USER_ACTIONS`, `ROLE_ACTIONS`. Lõi **không tự mở đường**: app gọi `mountActions(app, [...AUTH_ACTIONS, ...USER_ACTIONS, ...ROLE_ACTIONS, ...USER_META_ACTIONS])` và gỡ route tự làm cùng đường dẫn (§17). App chỉ khai quyền, vai, khoá tuỳ chọn (§2, §3) và nghe sự kiện (§16.4). Thiết kế gốc: open-silk `docs/phases/PHASE-003-KHUNG-QUAN-TRI-CHUNG/50-NGUOI-DUNG-DANG-NHAP-VAI.md` (chủ duyệt 2026-12-04).

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-18 | Id action, đường dẫn, quyền gác, đầu vào / đầu ra của §10, §12, §16 là **bộ chuẩn** mọi app dùng; app không viết bản riêng của cùng việc. Mọi action ở đây `expose.mcp: false`, `ai: 'deny'` (đổi quyền, mật khẩu, phiên là việc của người — R-SEC-7); khoá API không gọi được action ghi (`AUTHZ_USER_ONLY`) | SC-USER-8, SC-USER-11 |

### 10.1 Phiên của chính người gọi

Route công khai khai `config.public` và **đi qua bộ hãm** (§14.2). Thân yêu cầu chứa mật khẩu / mã là đầu vào bí mật (R-USER-30), không có schema công khai; schema đầu ra ở `schema/users/auth.schema.json` (`UserSummary` là phần `user` của `LoginResult` / `MeResult`; lỗi mang `details` theo `AuthErrorDetails`, lý do khai ở [ERRORS](BIZCITY-ERRORS-v1.md) §4d).

| Action | HTTP | Quyền | Việc | Vào → ra | Lỗi (`details.reason`) |
|---|---|---|---|---|---|
| `core.auth.login` | `POST /api/v1/auth/login` | công khai | tìm đơn vị (mã đơn vị, hoặc tên miền đã gắn một đơn vị — khi đó ô mã đơn vị ẩn) ⇒ đặt ngữ cảnh RLS đơn vị ⇒ tìm `(tenant, email)` ⇒ kiểm mật khẩu (email không có: vẫn chạy scrypt trên hash giả) ⇒ kiểm tạm khoá, `is_active` ⇒ tạo phiên (§11) ⇒ ghi `last_login_at`. Thứ tự quyết định = `loginOutcome` (§14.1) | `{tenantCode?, email, password}` → `LoginResult` | `AUTH_INVALID_CREDENTIALS`, `AUTH_TEMPORARILY_LOCKED`, `AUTH_THROTTLED`, `AUTH_ACCOUNT_DISABLED` (chỉ khi đúng mật khẩu) |
| `core.auth.refresh` | `POST /api/v1/auth/refresh` | công khai (mang vé làm mới) | xoay vé (§11); vé vừa được thay ⇒ chỉ vé truy cập (R-USER-39) | `{refreshToken}` hoặc cookie → `LoginResult` | `AUTH_SESSION_REVOKED`, `AUTH_REFRESH_REUSED` |
| `core.auth.logout` | `POST /api/v1/auth/logout` | đã đăng nhập | thu hồi phiên hiện tại; `all: true` ⇒ mọi phiên của người này + `session_version++` (thay `logout-others`) | `{all?}` → `{revoked}` | — |
| `core.auth.me` | `GET /api/v1/auth/me` | đã đăng nhập | người, vai, đơn vị, quyền hiệu lực, cờ phải đổi mật khẩu, số phiên mở | → `MeResult` | `UNAUTHORIZED` |
| `core.auth.change-password` | `POST /api/v1/auth/change-password` | đã đăng nhập (kể cả khi phải đổi mật khẩu) | kiểm mật khẩu cũ ⇒ chính sách (§13.1) ⇒ ghi hash, `password_set_at`, bỏ `must_change_password` ⇒ `session_version++` + thu hồi mọi phiên khác ⇒ cấp vé mới cho máy này | `{currentPassword, newPassword}` → `LoginResult` | `AUTH_INVALID_CREDENTIALS`, `AUTH_TEMPORARILY_LOCKED` (R-USER-36), `AUTH_PASSWORD_WEAK` |
| `core.auth.password.forgot` | `POST /api/v1/auth/password/forgot` | công khai | nếu `(tenant, email)` có và đang hoạt động ⇒ huỷ mã cũ, tạo mã `password_reset` (§12), gửi thư; **luôn trả cùng một câu** | `{tenantCode?, email}` → `AcceptedResult` | `AUTH_THROTTLED` |
| `core.auth.password.reset` | `POST /api/v1/auth/password/reset` | công khai (mang mã) | mã đúng loại, còn hạn, chưa dùng ⇒ đặt mật khẩu ⇒ đánh dấu dùng ⇒ `session_version++`, thu hồi mọi phiên. **Không** tự đăng nhập (Q-U-4) | `{token, newPassword}` → `{ok: true}` | `AUTH_TOKEN_INVALID`, `AUTH_PASSWORD_WEAK` |
| `core.auth.invite.inspect` | `GET /api/v1/auth/invite?token=…` | công khai (mang mã) | đọc lời mời để vẽ trang nhận lời mời; **không** tiêu mã | → `InviteInspect` | `AUTH_TOKEN_INVALID` |
| `core.auth.invite.accept` | `POST /api/v1/auth/invite/accept` | công khai (mang mã) | đặt mật khẩu (+ sửa họ tên) ⇒ `password_set_at` ⇒ tiêu mã ⇒ phát `core.user.activated` ⇒ đăng nhập luôn | `{token, fullName?, newPassword}` → `LoginResult` | `AUTH_TOKEN_INVALID`, `AUTH_PASSWORD_WEAK` |
| `core.auth.register` | `POST /api/v1/auth/register` | công khai, **chỉ khi** `bizcity.auth.self_signup` ≠ `off` | `request` ⇒ tạo người dùng chờ duyệt (`is_active = false`, `signup_pending = true`) + báo quản trị; `open` ⇒ tạo với vai `bizcity.auth.self_signup_role`, gửi thư xác nhận (§12). Cùng câu dù email đã có. Không bao giờ tạo đơn vị mới | `{tenantCode?, email, fullName, password}` → `AcceptedResult` | `AUTH_SIGNUP_DISABLED` (404, không lộ), `AUTH_PASSWORD_WEAK`, `AUTH_THROTTLED` |

`AUTH_STEP_UP_REQUIRED` không dùng ở đổi mật khẩu (mật khẩu cũ đã là bước xác thực lại). `currentPassword` sai được đếm ở bộ hãm `change-password.user` (R-USER-36). Mật khẩu mới qua chính sách §13.1 với `bizcity.auth.password_min_length` (như quên / nhận lời mời / đăng ký / đặt lại). Kết quả đổi mật khẩu dùng chung hình `LoginResult` (bản thiết kế ghi `{accessToken, refreshToken}` — `LoginResult` chứa đủ hai trường đó, Q-USER-9).

### 10.2 Vé truy cập và cổng "phải đổi mật khẩu"

Vé truy cập vẫn là JWT HS256 của R-USER-6, thêm claim **`ssn`** = id phiên (`user_sessions.id`); hình đủ ở `AccessTokenClaims`. **Không dùng `sid`** cho phiên — `sid` là site (R-SITE-4).

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-19 | Vé truy cập sống **≤ 30 phút** và mang `ssn`. Mỗi yêu cầu, `checkSession` kiểm `session_version`, `authz_version` **và** phiên `ssn` còn hiệu lực (một truy vấn, không đệm): chưa thu hồi, **hoặc** <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 --> đã thu hồi với lý do `rotated` mà họ phiên còn một dòng sống (làm mới ở một cửa sổ không cắt vé truy cập cửa sổ khác đang dùng; vé đó tự hết hạn trong ≤ 30 phút). Thu hồi vì lý do khác ⇒ hết ngay. Vé không có `ssn` (phát trước 1.2.0, 12 giờ) còn hợp lệ tới hết hạn trong thời kỳ chuyển (§17) rồi bị từ chối | SC-USER-11 |
| R-USER-22 | Khi `users.must_change_password = true`, cửa xác thực chỉ cho gọi `core.auth.me`, `core.auth.change-password`, `core.auth.logout`; action khác ⇒ `FORBIDDEN` + `AUTH_PASSWORD_CHANGE_REQUIRED` | SC-USER-7 |

## 11. Phiên và vé làm mới

| | Giá trị |
|---|---|
| Vé làm mới | mã mờ 32 byte ngẫu nhiên, base64url không đệm (43 ký tự); **chỉ lưu băm** (§14.3) ở `user_sessions.refresh_hash` |
| Xoay | mỗi lần `core.auth.refresh` thành công: dòng cũ thu hồi với lý do `rotated`, dòng mới **cùng `family_id`**, vé mới; vé truy cập mới mang `ssn` = id dòng mới |
| Hạn | vé mới hết hạn ở `min(đầu họ + 30 ngày, lúc cấp + 14 ngày)` — 14 ngày không dùng, 30 ngày tuyệt đối (`refreshExpiresAt`) |
| Dùng lại vé đã xoay, **≤ 30 giây** sau lúc xoay <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 --> | chỉ **một vé truy cập** (R-USER-39); không thu hồi gì |
| Dùng lại vé đã xoay, sau 30 giây | thu hồi **cả họ** (lý do `refresh_reused`) + một bản ghi bằng chứng ⇒ `AUTH_REFRESH_REUSED` |
| Vé không có / đã thu hồi lý do khác / hết hạn / người bị khoá / `session_version` đã tăng | `AUTH_SESSION_REVOKED` (một câu) |
| Lưu ở trình duyệt | vé truy cập trong bộ nhớ; vé làm mới trong cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth` khi cùng gốc, thân JSON khi khác gốc (app di động) — khi ở cookie, `LoginResult` không có `refreshToken`. <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 --> Trả lời của `core.auth.refresh` không có cả `refreshToken` lẫn `refreshExpiresAt` = vé gửi lên vừa được thay: máy khách giữ vé ở thân **phải bỏ** vé đó (gửi lại sau 30 giây là thu hồi cả họ), dùng vé truy cập tới hết hạn rồi đăng nhập lại |
| Danh sách phiên | `SessionInfo`: id, tạo, dùng gần nhất, hạn, thiết bị, IP **che một khúc** (`203.0.113.*`, IPv6 `/64`); không bao giờ trả băm vé |

Quyết định xoay là hàm thuần `refreshDecision` (vector §15.3).

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-20 | Vé làm mới dùng một lần và xoay; dùng lại vé đã xoay ⇒ thu hồi cả họ phiên + bằng chứng, trừ khoảng cho phép của R-USER-39 <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 --> | SC-USER-10, SC-USER-11 |
| R-USER-39 <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 --> | **Khoảng cho phép** `refreshGraceSeconds` = **30 giây** tính từ lúc xoay, theo đồng hồ CSDL (không phải đầu giao dịch). Vé vừa được thay đổi được **đúng một thứ: vé truy cập**, hạn `min(30 phút, hạn của phiên nối tiếp)`, `ssn` = dòng **đang sống** của họ phiên (không phải dòng đã xoay). **Không** vé làm mới, **không** dòng `user_sessions` mới, **không** đặt hay xoá cookie (cookie đúng là của cửa sổ vừa xoay). Điều kiện: họ phiên còn dòng chưa thu hồi và chưa hết hạn, người còn hoạt động, `session_version` không đổi; không có dòng sống ⇒ `AUTH_SESSION_REVOKED`. Mỗi lần dùng ghi một bằng chứng `rotated_grace` (kết quả đạt, không phải dùng lại). Không biết lúc xoay (`rotatedAgoSec` rỗng) ⇒ coi như đã quá hạn. Số này không phải cài đặt đơn vị, không nới | SC-USER-10, SC-USER-11 |
| R-USER-40 <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 --> | Làm mới và đăng xuất / thu hồi của **cùng một họ phiên** chạy lần lượt (khoá theo họ tới hết giao dịch) và đọc trạng thái **sau** khi giữ khoá: xong đăng xuất thì không còn dòng nào sống, dù có lần làm mới chạy cùng lúc. Mỗi họ có nhiều nhất một dòng sống | SC-USER-11 |
| R-USER-21 | **Thu hồi:** khoá người dùng, đổi vai chính, đổi / đặt lại mật khẩu ⇒ `session_version++` **và** thu hồi mọi dòng `user_sessions` của người đó (đổi mật khẩu: giữ máy đang đổi bằng vé mới). Gán / thu hồi vai phụ, đổi luật vai riêng ⇒ chỉ `authz_version++` (quyền tính lại ở yêu cầu kế, không đăng xuất). Đăng xuất là thu hồi phía máy chủ, không chỉ xoá vé ở trình duyệt. <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 --> Đăng xuất máy này và `core.users.sessions.revoke` theo một phiên thu hồi **họ** của phiên đó (vé của người gọi có thể gắn với dòng đã được thay), nên mọi vé truy cập của lần đăng nhập đó hết ngay | SC-USER-11 |

## 12. Mã một lần — mời, đặt lại mật khẩu, xác nhận đăng ký

Một bảng `user_tokens` cho mọi mã dùng một lần (§15.2). `kind`: `invite` · `password_reset` · `signup_verify`.

| Luồng | Tạo bởi | Hạn | Tiêu bởi | Kết quả |
|---|---|---|---|---|
| Mời | `core.users.invite` / `.invite.resend` | **72 giờ** (`bizcity.auth.invite_ttl_hours`, chỉ được ngắn hơn) | `core.auth.invite.accept` | đặt mật khẩu, đăng nhập luôn |
| Quên / đặt lại | `core.auth.password.forgot`, `core.users.reset-password` (`mode: 'email'`) | **30 phút** | `core.auth.password.reset` | đặt mật khẩu, thu hồi mọi phiên, không tự đăng nhập |
| Xác nhận đăng ký (`open`) | `core.auth.register` | 24 giờ (Q-USER-6) | `core.auth.signup.verify` — `POST /api/v1/auth/signup/verify` (công khai, mang mã; đi qua bộ hãm `token.ip`) <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> | `password_set_at` được ghi ⇒ đăng nhập được |

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-23 | Mã một lần: 32 byte ngẫu nhiên (base64url 43 ký tự), **chỉ lưu băm**, tra bằng băm (không so chuỗi), dùng **một** lần, mã mới huỷ mã còn sống cùng `(user, kind)`. Sai / hết hạn / đã dùng / bị huỷ / sai loại ⇒ **cùng một** lý do `AUTH_TOKEN_INVALID` (`oneTimeTokenDecision`). Liên kết trong thư đặt mã sau `#` (`<origin>/#/dang-nhap/moi?token=…`, `…/dat-lai?token=…`) để mã không vào log máy chủ web | SC-USER-10 |
| R-USER-28 | Tự đăng ký theo cài đặt đơn vị `bizcity.auth.self_signup` = `off` (mặc định) · `request` (chờ quản trị duyệt) · `open` (vào ngay với vai `bizcity.auth.self_signup_role` — chỉ vai **không** có quyền rủi ro cao — và chỉ email thuộc `bizcity.auth.self_signup_domains` nếu khai). `off` ⇒ `404` + `AUTH_SIGNUP_DISABLED`. Không bao giờ tạo đơn vị mới (đó là `bizcity_site_provisioning@1`) | SC-USER-11 |

Thư mời / đặt lại đi bằng **bộ gửi email của đơn vị** (kênh `email` đã cấu hình, kiểu thư giao dịch: người nhận là một địa chỉ, không qua tuỳ chọn tắt thông báo, không gộp), tên người gửi = tên đơn vị; mẫu thư ở lõi. Chưa có bộ gửi ⇒ quản trị nhận `VALIDATION_ERROR` + `EMAIL_CHANNEL_MISSING` (chỉ còn cách "mật khẩu tạm"); trang quên mật khẩu của người dùng vẫn trả cùng một câu.

## 13. Chính sách

Số dưới đây là **mặc định của chuẩn**; cài đặt đơn vị `bizcity.auth.*` (khoá của lõi, phạm vi `tenant`, gác `settings:write`, đọc bằng `core.settings.values`) chỉ được **siết chặt hơn**, không nới (`AuthSettings`).

| Mục | Giá trị 1.2.0 | Cài đặt đơn vị |
|---|---|---|
| Vé truy cập | 30 phút | — |
| Vé làm mới | 14 ngày không dùng · 30 ngày tuyệt đối | — |
| Khoảng cho phép của vé vừa được thay <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 --> | 30 giây, chỉ vé truy cập (R-USER-39) | — |
| Lời mời | 72 giờ | `bizcity.auth.invite_ttl_hours` 1…72 |
| Mã đặt lại mật khẩu | 30 phút | — |
| Mã xác nhận đăng ký | 24 giờ | — |
| Mật khẩu | ≥ 10, ≤ 128 ký tự (`PasswordPolicy`) — áp cho đổi mật khẩu, quên / đặt lại, nhận lời mời, đăng ký, mật khẩu tạm | `bizcity.auth.password_min_length` 10…128 (chỉ nâng, không hạ dưới 10) |
| Tạm khoá | 5 lần sai liên tiếp ⇒ 15 phút, gấp đôi mỗi lần lặp, trần 24 giờ (đăng nhập; cùng số cho dò mật khẩu hiện tại — R-USER-36) | `bizcity.auth.lockout_threshold` 3…5 (chỉ **siết**: hạ từ 5 xuống 3…5, không nâng trên 5) |
| Bộ hãm | §14.2 | — |
| Xác thực lại | 10 phút (`step_up_minutes` của `bizcity_authorization@1` §5) | — |
| Tự đăng ký | `off` | `bizcity.auth.self_signup`, `…_role`, `…_domains` |

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-27 | Khoá `bizcity.auth.*` là của lõi (app không khai lại); giá trị đơn vị chỉ siết chặt hơn mặc định (`AuthSettings`): giá trị nới ⇒ từ chối khi lưu, không âm thầm cắt. <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> `password_min_length` là **một** cài đặt dùng chung cho mọi luồng đặt mật khẩu của §13.1; `lockout_threshold` ∈ 3…5 áp cho cả tạm khoá đăng nhập lẫn hai bộ hãm của R-USER-36 | SC-USER-9 |

### 13.1 Mật khẩu (NIST 800-63B)

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-24 | Mật khẩu mới (đổi, đặt lại, nhận lời mời, đăng ký, mật khẩu tạm do lõi sinh) qua `checkPassword`: độ dài đếm bằng **điểm mã Unicode sau NFC**; so sánh ở dạng **NFKC + chữ thường**; thứ tự luật `length_max` → `length_min` → `same_as_email` (bằng email hoặc phần trước `@`) → `same_as_tenant` (bằng tên đơn vị) → `common` (danh sách mật khẩu phổ biến ≥ 10 000 mục **đóng gói trong lõi**, không gọi dịch vụ ngoài; phải chứa `commonSample` của tệp vector). **Không** luật thành phần (chữ hoa, số, ký tự đặc biệt); không cắt khoảng trắng. Trượt ⇒ `VALIDATION_ERROR` + `AUTH_PASSWORD_WEAK`, `details` = `PasswordWeakDetails` (`rule`). Hash giữ scrypt dạng `scrypt$<salt hex>$<hash hex>` của `core/security/password.ts`; hash cũ dùng tiếp | SC-USER-10 |

## 14. Bảo mật

### 14.1 Không lộ tài khoản, thời gian như nhau

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-25 | `login`, `password.forgot`, `register`, `invite.inspect` trả **cùng mã, cùng câu, cùng hình** cho email có và không có. Login với email không có vẫn chạy scrypt trên một hash giả; email không có **được đếm và tạm khoá như email có**. Chỉ khi **đúng mật khẩu** mới nói "tài khoản đã khoá / chờ duyệt" (`AUTH_ACCOUNT_DISABLED`). Thứ tự quyết định đăng nhập (`loginOutcome`): bộ hãm IP ⇒ đang tạm khoá (không kiểm mật khẩu, không đếm thêm) ⇒ sai (đếm; lần chạm ngưỡng trả luôn `AUTH_TEMPORARILY_LOCKED`) ⇒ đã khoá / chờ duyệt (không đặt lại bộ đếm) ⇒ đạt (bộ đếm về 0) | SC-USER-10, SC-USER-11 |

### 14.2 Bộ hãm và tạm khoá

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-26 | Bộ đếm **dùng chung mọi bản API** (bảng `auth_throttle`, không bộ nhớ từng tiến trình). Khoá đếm = `sha256` hex của `<loại>\n<tenant>\n<email>` hoặc `<loại>\n<ip>` (`bucketHash`); email chuẩn hoá `trim + NFKC + chữ thường` (`normEmail`); IPv6 gộp theo `/64` (`normIp`). **Không lưu email / IP rõ.** Cửa sổ cố định (`windowStart`). Vượt ⇒ `429` + `Retry-After` (giây tới hết cửa sổ) + `RATE_LIMITED` | SC-USER-10 |

| Bộ hãm | Ngưỡng | Lý do khi vượt |
|---|---|---|
| tài khoản `(tenant, email)` — sai mật khẩu liên tiếp | lần thứ 5, 10, 15… ⇒ khoá `min(15 phút × 2^(k−1), 24 giờ)` (`lockoutSeconds`: 900, 1 800, 3 600, … 86 400). Đếm từ lần đúng gần nhất / lần quản trị gỡ (`core.users.clear-lockout`); lưu ở `users.failed_login_count`, `users.locked_until` khi người có thật, ở `auth_throttle` khi không | `AUTH_TEMPORARILY_LOCKED` (+ `retryAfter`) |
| `login.ip` | 50 / IP / 15 phút | `AUTH_THROTTLED` |
| `forgot.email` | 3 / `(tenant, email)` / giờ | `AUTH_THROTTLED` (cùng câu cho email có / không) |
| `register.ip` | 10 / IP / giờ | `AUTH_THROTTLED` |
| `token.ip` (`invite.inspect`, `invite.accept`, `password.reset`, `signup.verify`) | 30 / IP / 15 phút | `AUTH_THROTTLED` |
| `change-password.user` <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> — `currentPassword` sai ở `core.auth.change-password` | khoá theo `(tenant, user)`; lần sai thứ 5, 10, 15… ⇒ khoá `lockoutSeconds` (900, 1 800, 3 600, … 86 400), cùng số với tạm khoá đăng nhập | `AUTH_TEMPORARILY_LOCKED` (+ `retryAfter`) |
| `stepup.user` <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> — `confirmPassword` sai ở bước xác thực lại (§14.4) | như trên, **bộ đếm riêng** | `AUTH_TEMPORARILY_LOCKED` (+ `retryAfter`) |

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-36 <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> | Hai bộ hãm dò mật khẩu hiện tại của **người đã đăng nhập**, khoá theo `(tenant, user)` (`bucketHash(kind, [tenant, userId])`, không email / IP rõ), ngưỡng và thời gian khoá dùng chung `lockoutSeconds` / `bizcity.auth.lockout_threshold` của tạm khoá đăng nhập; mỗi bộ đếm riêng. Thứ tự (`guessOutcome`): đang khoá ⇒ `429` + `AUTH_TEMPORARILY_LOCKED`, **không** kiểm mật khẩu, **không** đếm thêm ⇒ sai (đếm; lần chạm ngưỡng khoá luôn) ⇒ đúng (bộ đếm của bộ đó về 0). Sai mà chưa chạm ngưỡng ⇒ `401` + `AUTH_INVALID_CREDENTIALS`. Vì có hai bộ hãm riêng, kẻ có phiên bị đánh cắp không thể dò mật khẩu qua đổi mật khẩu hay xác thực lại mà không bị khoá. Trạng thái khoá lưu ở `auth_throttle` (cột `locked_until`, §15.2) | SC-USER-10, SC-USER-11 |

### 14.3 Bí mật và băm

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-30 | Mật khẩu, mã mời, mã đặt lại, vé làm mới, vé truy cập **không bao giờ** vào log, `audit_logs`, `action_requests`, sự kiện, thông báo lỗi: runtime loại các trường này khỏi đầu vào **trước** khi băm / lưu (`bizcity_action@1` §4.3). Mật khẩu tạm do lõi sinh trả **một lần** trong kết quả action và bị che trong `action_requests`. Băm mã lưu CSDL = `sha256` hex chữ thường trên byte UTF-8 của chuỗi mã **đúng như gửi** (không giải base64) — `tokenHash`. <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> Máy chủ **phải** che tham số truy vấn `token` (và mọi mã một lần, mật khẩu, vé làm mới) khỏi log yêu cầu / log truy cập / công cụ theo dõi trước khi ghi; `GET /auth/invite?token=` (`core.auth.invite.inspect`) **giữ là GET** (liên kết trong thư đặt mã sau `#` nên mã không tới máy chủ qua đường dẫn ở luồng trình duyệt thường; ai gọi GET trực tiếp vẫn phải được che) | SC-USER-10, SC-USER-11 |

### 14.4 Xác thực lại

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-29 | Gán vai (hệ thống hoặc riêng) có quyền `risk: high` đòi người gán **nhập lại mật khẩu** trong 10 phút trước đó (`stepUpValid`: 0 ≤ bây giờ − lúc xác nhận ≤ 600 giây); thiếu ⇒ `FORBIDDEN` + `AUTH_STEP_UP_REQUIRED`. Lần xác nhận gắn vào phiên `ssn`, không gắn vào người | SC-USER-10, SC-USER-11 |

## 15. Dữ liệu

### 15.1 Trạng thái người dùng — suy ra, không có cột

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-31 | Trạng thái (`UserStatus`) **suy ra** từ cột, không thêm cột "status"; ưu tiên từ trên xuống (`userStatus`) | SC-USER-10 |

| `UserStatus` | Điều kiện (ưu tiên từ trên xuống) |
|---|---|
| `pending_approval` | `NOT is_active` và `signup_pending` |
| `locked` | `NOT is_active` (lý do + người khoá đọc từ bằng chứng; lời mời bị thu hồi cũng ở đây) |
| `invited` | `password_set_at IS NULL` (lời mời còn / hết hạn đọc từ `user_tokens`) |
| `temporarily_locked` | `locked_until > now()` |
| `must_change_password` | `must_change_password` |
| `active` | còn lại: `is_active`, `password_set_at IS NOT NULL`, không tạm khoá |

`password_set_at IS NULL` ⇒ không có mật khẩu dùng được: đăng nhập trả `AUTH_INVALID_CREDENTIALS` như sai mật khẩu.

### 15.2 Cột và bảng bắt buộc

Mô tả **năng lực**, không phải câu lệnh SQL của một hệ CSDL cụ thể; số migration giữ ở repo hiện thực. Mọi bảng có `tenant_id` + RLS FORCE trừ `auth_throttle`.

| Bảng | Phải có | Luật |
|---|---|---|
| `users` (thêm) | `password_set_at` (thời điểm, rỗng được), `must_change_password` (mặc định sai), `invited_at`, `invited_by`, `signup_pending` (mặc định sai), `failed_login_count` (mặc định 0), `locked_until` | dòng có sẵn nhận `password_set_at = created_at` (người dùng cũ coi như đã có mật khẩu) |
| `user_sessions` | `id, tenant_id, user_id, refresh_hash, family_id, created_at, last_used_at, expires_at, revoked_at, revoked_reason, user_agent, ip_prefix` | chỉ lưu **băm** vé; `revoked_reason` ∈ `rotated · logout · logout_all · refresh_reused · expired · user_state · admin · password_changed`; dọn dòng hết hạn > 30 ngày bằng việc định kỳ; có chỗ ghi "đã qua bước 2" cho 2FA sau này |
| `user_tokens` | `id, tenant_id, user_id, kind, token_hash, expires_at, used_at, created_by, revoked_at` | băm duy nhất; một mã còn sống mỗi `(user, kind)`; giữ 30 ngày sau khi dùng / hết hạn rồi xoá |
| `auth_throttle` | `bucket_hash, window_start, count`, `locked_until` (rỗng được; chỉ dùng cho bộ hãm kiểu khoá của R-USER-36) | bảng cơ chế trước đăng nhập: không RLS, chỉ truy cập qua một hàm hẹp; không email / IP rõ; dọn > 1 ngày |

Đăng nhập chạy **trước** khi có người dùng: action đặt ngữ cảnh đơn vị từ mã đơn vị / tên miền rồi mới đọc `users` (RLS FORCE), **không** dùng vai bỏ RLS.

### 15.3 Vector thuật toán

`schema/users/vectors/auth-algorithms.vectors.json` — đáp án sinh từ bản tham chiếu `tools/lib/users-auth.mjs`: chính sách mật khẩu (18 ca, gồm NFD / NFC, emoji, chữ toàn độ rộng), lịch tạm khoá (15 ca), hình + băm mã, chuẩn hoá email / IP, khoá bộ hãm, cửa sổ, kết quả đăng nhập (16 ca), xoay vé (19 ca; 1.3.0 thêm 10 ca khoảng cho phép), mã một lần, hạn mã, trạng thái suy ra (10 ca), xác thực lại; 1.2.1: khoá hai bộ hãm dò mật khẩu (`guessBuckets`, ba khoá mới trong `buckets`) và 15 ca `guess` (`guessOutcome`). Hiện thực nào (TypeScript ở open-core, PHP) cũng phải ra đúng các giá trị này.

## 16. Quản trị người dùng và vai — `core.users.*` · `core.roles.*`

### 16.1 `core.users.*`

| Action | HTTP | Quyền | Việc | Idem. | Sự kiện |
|---|---|---|---|---|---|
| `core.users.list` | `GET /api/v1/users` | `users:read` | danh sách (tên, email, vai chính, vai còn hiệu lực + phạm vi, `UserStatus`, đăng nhập gần nhất, số phiên); lọc / sắp / con trỏ (`bizcity_list@1`); xuất CSV có bằng chứng | đọc | — |
| `core.users.get` | `GET /api/v1/users/:id` | `users:read` | hồ sơ + lần gán còn hiệu lực + phiên đang mở (`SessionInfo`) + khoá tuỳ chọn `adminVisible` | đọc | — |
| `core.users.invite` | `POST /api/v1/users/invite` | `users:write` | tạo dòng `users` (mật khẩu không dùng được, `invited_at`), mã mời (§12), gửi thư; tuỳ chọn một lần gán vai cùng lúc | required | `core.user.invited` |
| `core.users.invite.resend` · `.invite.revoke` | `POST /api/v1/users/:id/invite/resend` · `/revoke` | `users:write` | gửi lại (mã mới huỷ mã cũ) / thu hồi lời mời (`is_active = false`, giữ dòng) | natural | — |
| `core.users.create` | `POST /api/v1/users` | `users:write` | tạo ngay với **mật khẩu tạm do lõi sinh** (qua R-USER-24), trả một lần, `must_change_password = true`; không có mật khẩu mặc định chung | required | `core.user.activated` |
| `core.users.update` | `PATCH /api/v1/users/:id` | `users:write` | họ tên; vai chính (đổi ⇒ R-USER-21) | required | `core.user.role-changed` |
| `core.users.lock` | `POST /api/v1/users/:id/lock` | `users:write` | hỏi hook `user.beforeDeactivate` (app được chặn) ⇒ `is_active = false` + R-USER-21; lý do bắt buộc | natural | `core.user.locked` |
| `core.users.unlock` | `POST /api/v1/users/:id/unlock` | `users:write` | `is_active = true`; lý do | natural | `core.user.unlocked` |
| `core.users.clear-lockout` | `POST /api/v1/users/:id/clear-lockout` | `users:write` | gỡ **tạm khoá** do sai mật khẩu (`failed_login_count = 0`, `locked_until = null`) | natural | — |
| `core.users.reset-password` | `POST /api/v1/users/:id/reset-password` | `users:write` | `mode: 'email'` ⇒ như quên mật khẩu; `mode: 'temporary'` ⇒ mật khẩu tạm hiện một lần + phải đổi. Cả hai: R-USER-21 | required | — |
| `core.users.sessions.revoke` | `POST /api/v1/users/:id/sessions/revoke` | `users:write` | thu hồi một phiên (`sessionId`) hoặc tất cả | natural | — |
| `core.users.effective-permissions` | `GET /api/v1/users/:id/effective-permissions` | `users:read` | quyền hiệu lực + nguồn (vai chính / vai phụ / cho / cấm) | đọc | — |

### 16.2 `core.roles.*`

| Action | HTTP | Quyền | Việc | Idem. | Sự kiện |
|---|---|---|---|---|---|
| `core.roles.list` | `GET /api/v1/roles` | `roles:read` | vai hệ thống (từ sổ, kèm app) + vai riêng (kể cả ngừng dùng) + số người giữ | đọc | — |
| `core.roles.get` | `GET /api/v1/roles/:key` | `roles:read` | vai + ma trận quyền (từ vai gốc / cho / cấm, nhóm theo module, cột rủi ro) | đọc | — |
| `core.roles.permissions` | `GET /api/v1/roles/permissions` | `roles:read` | sổ quyền đang chạy (khoá, nhãn, module, rủi ro, `impliedBy`) | đọc | — |
| `core.roles.create` | `POST /api/v1/roles` | `roles:write` | mã `r-<slug>`, tên, loại `job · privilege · restriction`, vai gốc (không `owner`), luật ban đầu | required | `core.role.changed` |
| `core.roles.update` | `PATCH /api/v1/roles/:key` | `roles:write` | đổi tên; thêm / gỡ luật (gỡ ghi người + lý do); mỗi lần lưu `version++` ⇒ `authz_version++` | required | `core.role.changed` |
| `core.roles.archive` | `POST /api/v1/roles/:key/archive` | `roles:write` | ngừng dùng (`is_active = false`); lần gán còn đó, không cấp gì; không xoá | natural | `core.role.changed` |
| `core.roles.assign` | `POST /api/v1/users/:id/roles` | `users:write` | gán vai hệ thống **hoặc** vai riêng × phạm vi (`tenant · branch · warehouse · org_unit`) × mục đích (`operate · approve · report · export`) × hiệu lực × **lý do**; quyền rủi ro cao ⇒ R-USER-29 | required | `core.role.assigned` |
| `core.roles.revoke` | `POST /api/v1/users/:id/roles/:assignmentId/revoke` | `users:write` | ghi `revoked_*` + lý do ≥ 3 ký tự; không sửa dòng cũ | natural | `core.role.revoked` |
| `core.roles.history` | `GET /api/v1/roles/history` | `roles:read` | lịch sử hợp nhất (`RoleHistoryItem`): gán / thu hồi, thêm / gỡ luật, tạo / sửa / ngừng vai, đổi vai chính; lọc theo người, vai, thời gian; xuất CSV | đọc | — |

Vai phạm vi chi nhánh / kho được **lưu và hiện** đúng; cấp quyền ở đâu do bộ giải phạm vi của `bizcity_authorization@1` quyết định — dòng chi nhánh không bao giờ được coi là cả đơn vị (Q-U-11).

### 16.3 Luật máy chủ

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-34 | Gom một chỗ, chạy ở máy chủ cho cả `core.users.*` và `core.roles.*`: còn ≥ 1 chủ sở hữu hoạt động (`CONFLICT` + `AUTHZ_LAST_OWNER`) · không tự khoá / đổi vai / đặt lại mật khẩu của chính mình qua action quản trị (`AUTHZ_SELF_ASSIGN`) · không cấp vai có quyền mình không có, không sửa người giữ quyền mình không có (`AUTHZ_ROLE_EXCEEDS_GRANTOR`) · không xoá người dùng (R-USER-4) · vai được gán phải có trong sổ (`isKnownRole`) · email trùng trong đơn vị ⇒ `CONFLICT` + `USER_EMAIL_TAKEN` kèm `UserStatus` của dòng cũ | SC-USER-11 |
| R-USER-35 | Mọi action ghi của §10–§16 để lại một dòng `audit_logs` (chuỗi băm) + `meta.receipt`; `core.roles.history` hợp nhất ba nguồn (`user_role_assignments`, `tenant_role_rules`, `audit_logs`), mỗi dòng có biên nhận khi có; gán / thu hồi / gỡ luật bắt buộc lý do | SC-USER-9 |

### 16.4 Sự kiện và hook cho app

Outbox, cùng giao dịch: `core.user.invited`, `core.user.activated`, `core.user.locked`, `core.user.unlocked`, `core.user.role-changed`, `core.role.assigned`, `core.role.revoked`, `core.role.changed`. Hook đọc đóng `user.beforeDeactivate` để app **chặn** khoá khi cần (vd còn ca bán mở); "sau khi khoá" dùng sự kiện, không dùng hook. Thân sự kiện không chứa bí mật (R-USER-30).

### 16.5 Quyền nền mới

| Quyền | Gác | Mặc định |
|---|---|---|
| `users:read` | xem người dùng, quyền hiệu lực (Q-U-6) | vai hệ thống của app tự quyết vai nào có |
| `roles:read` | xem vai, sổ quyền, lịch sử vai (Q-U-6) | như trên |
| `roles:write` | tạo / sửa / ngừng vai riêng (Q-U-5) | chỉ `owner` |
| `users:write` (đã có) | quản trị người dùng **và** gán / thu hồi vai | như cũ |

Ba quyền mới là **quyền nền** (`core_permissions` của `bizcity.authz.json`), tên giữ dạng riêng như `users:write` (R-USER-7). Trong thời kỳ chuyển, lõi chấp nhận `users:write` thay cho `users:read` / `roles:read` / `roles:write`.

**Cơ chế chuyển** <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 -->:

1. *Trước khi ba quyền mới có trong sổ quyền nền* (`core_permissions`): app / lõi **có thể** gác `core.users.list`, `get`, `effective-permissions` và `core.roles.list`, `get`, `permissions`, `history` (đọc) **và** `core.roles.create`, `update`, `archive` (ghi) bằng `users:write`. Không gác bằng quyền chưa có trong sổ (SC-USER-4).
2. *Khi `users:read`, `roles:read`, `roles:write` đã nằm trong sổ quyền nền của lõi*: cổng chuyển sang đúng ba quyền đó (một lần, ở bản phát hành lõi đưa chúng vào sổ); `users:write` **không còn** là quyền gác của các action đọc / vai nữa mà **suy ra** chúng: `users:write ⇒ users:read` và `roles:write ⇒ roles:read` (hàm ý, hiện ở `impliedBy` của `core.roles.permissions`). Vai đang có `users:write` vẫn xem được người dùng; **không** vì thế tự có `roles:write`.
3. `roles:write` là **`risk: high`**: không khớp mẫu đại diện (`*`, `roles:*`), không cấp cho khoá API hay trợ lý AI, gán cho người dùng tuân R-USER-29 (xác thực lại). Mặc định chỉ `owner`.
4. `core.roles.assign` / `revoke` giữ gác `users:write` ở cả hai pha.

### 16.6 User meta: quản trị xem được

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-32 | Định nghĩa khoá user meta có cờ `adminVisible` (mặc định `false`; ở `bizcity.authz.json` là `admin_visible`). `core.users.get` chỉ trả khoá có cờ này; bộ lọc đã lưu, cột, ghi chú riêng không bao giờ. Lõi đăng ký sẵn `bizcity.profile.locale`, `bizcity.profile.phone_display` (hiển thị, không dùng để đăng nhập hay phân quyền). `core.me.meta.*` gác bằng "đã đăng nhập" | SC-USER-4 |

### 16.7 `core.apikeys.*` — khoá API (Q-U-12) <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 -->

Khoá API (`api_keys`, §1) cũng quản bằng action của lõi, cùng khuôn `bizcity_action@1`; app mount cùng `mountActions` và không tự viết route khoá API.

| Action | HTTP | Quyền | Việc | Idem. |
|---|---|---|---|---|
| `core.apikeys.list` | `GET /api/v1/apikeys` | `users:write` (chuyển tiếp) | danh sách: `id`, tên, **tiền tố + 4 ký tự cuối**, `kind`, phạm vi, tạo bởi / lúc, dùng gần nhất, `revoked_at`; không bao giờ trả bí mật hay băm | đọc |
| `core.apikeys.create` | `POST /api/v1/apikeys` | `users:write` | tạo khoá: tên, phạm vi (trong `api_scopes` đã đăng ký), tuỳ chọn `kind`; trả **bí mật đúng một lần** trong kết quả; CSDL chỉ lưu băm + tiền tố + 4 ký tự cuối | required |
| `core.apikeys.revoke` | `POST /api/v1/apikeys/:id/revoke` | `users:write` | thu hồi (`revoked_at`, lý do); không xoá dòng; có hiệu lực ngay ở yêu cầu kế | natural |
| `core.apikeys.scopes` (tuỳ chọn) | `GET /api/v1/apikeys/scopes` | `users:write` | các phạm vi `registerApiScopes` đang có, kèm quyền chúng mở | đọc |

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-37 <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> | Bí mật khoá API sinh ngẫu nhiên phía máy chủ, **hiện đúng một lần** ở kết quả `core.apikeys.create` và bị che trong `action_requests`, `audit_logs`, sự kiện, log (R-USER-30); CSDL chỉ giữ băm (cùng quy tắc `tokenHash`: `sha256` hex trên chuỗi đúng như gửi), tiền tố và 4 ký tự cuối để nhận diện; mất bí mật ⇒ tạo khoá mới, không có "xem lại" | SC-USER-11 |
| R-USER-38 <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 --> | Quyền gác `users:write` trong thời kỳ chuyển; chuẩn **không** thêm `apikeys:write` ở 1.2.1 (xem lại khi có số đo). Khoá API **không bao giờ** gọi được action ghi (`AUTHZ_USER_ONLY`, R-USER-18) nên không tự tạo / thu hồi khoá; khoá không bao giờ mang quyền `risk: high` (`api_scopes` chứa quyền cao ⇒ SC-USER-4 chặn; lúc tạo ⇒ `FORBIDDEN` + `AUTHZ_HIGH_RISK_DELEGATION`). Khoá app (ADR-0011) là **cùng bảng**, phân biệt bằng thuộc tính `kind` (`app_key`) — không bảng thứ hai. Tạo / thu hồi để lại bằng chứng (R-USER-10, R-USER-35) kèm lý do khi thu hồi. Không đặt lý do lỗi mới: khoá không có ⇒ `NOT_FOUND`, thiếu quyền ⇒ `FORBIDDEN` + `AUTHZ_NO_ALLOW` | SC-USER-4, SC-USER-11 |

## 17. Route của lõi, chuyển app và kiểm mới

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-USER-33 | App **không** tự đăng ký route dưới `/api/v1/auth/*`, `/api/v1/users*`, `/api/v1/roles*` — các đường dẫn đó thuộc `core.auth.*`, `core.users.*`, `core.roles.*`. Ngoại lệ tới khi lõi làm SSO: `/api/v1/auth/wp-sso*` và `/api/v1/auth/dev-login*` (đăng nhập thử chỉ bật ở máy dev). Hai route cùng đường dẫn khi mount ⇒ lõi báo lỗi khởi động | SC-USER-8 |

**Thời kỳ chuyển** (đề xuất hai bản phát hành của lane R): (1) lõi ra action, route cũ của app chạy tiếp, app chọn **một** bên khi mount; (2) app gỡ route riêng, mount bộ lõi, giữ id cũ (`core.user.create / update / role-assign / role-revoke` của open-ketoan) làm bí danh; vé không `ssn` hợp lệ tới hết hạn; (3) hết thời kỳ: bỏ bí danh, SC-USER-8 chặn (`--strict-routes`).

| Mã | Lane | Kiểm | Công cụ |
|---|---|---|---|
| SC-USER-7 | CONTRACT | `GET /api/v1/auth/me` trả `MeResult` khớp ma trận; người dùng `is_active = false` ⇒ 401; `must_change_password` ⇒ action khác 403 + `AUTH_PASSWORD_CHANGE_REQUIRED` | đề xuất — `spine-contract` |
| SC-USER-8 | HOUSE | repo không đăng ký route dưới `/api/v1/auth`, `/api/v1/users`, `/api/v1/roles` (trừ `wp-sso`, `dev-login`); bỏ qua mã giao diện (`web`, `client`, `frontend`), test, mock. Thời kỳ chuyển: cảnh báo; `--strict-routes`: chặn. Bộ mẫu thử ngược `tools/fixtures/users-routes` | `tools/users-check.mjs --repo` |
| SC-USER-9 | — | vector `schema/users/auth.schema.json` đúng / sai; chuẩn nhắc đủ mọi định nghĩa và mọi lý do; `BIZCITY-ERRORS` có đủ lý do | `tools/users-check.mjs` |
| SC-USER-10 | — | vector thuật toán §15.3 khớp bản tham chiếu; **thử đột biến**: 13 bản hỏng có chủ ý (không trần 24 giờ, hex chữ hoa, đếm UTF-16, lộ "đã khoá", không đếm email lạ, dùng lại vé chỉ bị từ chối, lý do "hết hạn" riêng, IPv6 không gộp; 1.2.1: dò mật khẩu sai không đếm, đang khoá vẫn kiểm mật khẩu; 1.3.0: vé vừa xoay được cấp vé làm mới, khoảng cho phép không hết, khoảng cho phép bỏ qua đăng xuất) đều phải bị bắt | `tools/users-check.mjs` |
| SC-USER-11 | CONTRACT | HTTP thật trên CSDL thật: email có / không có cùng mã + câu + hình (login, forgot, register, invite inspect); tạm khoá trả `Retry-After`; dùng lại vé làm mới sau 30 giây ⇒ cả họ bị thu hồi; trong 30 giây ⇒ chỉ vé truy cập, không `Set-Cookie`, không dòng phiên mới; khoá ⇒ 401 ở yêu cầu kế; bí mật không có trong `action_requests` / `audit_logs`; RLS: đơn vị A không thấy người của B | đề xuất — `spine-contract`; nghiệm thu ở open-silk PHASE-003 · 50 B10 |

## 18. Câu hỏi mở (1.2.0)

Không câu nào chặn hiện thực: mỗi câu có lựa chọn đang dùng trong chuẩn, xem lại khi có số đo hoặc khi chủ đổi ý.

| Mã | Câu | Đang dùng |
|---|---|---|
| Q-USER-3 | Nguồn danh sách mật khẩu phổ biến? | Lõi đóng gói ≥ 10 000 mục, chứa `commonSample` của vector; nguồn cụ thể chọn ở lõi (B4), ghi trong mã |
| Q-USER-4 | Khoảng ân hạn khi hai tab làm mới cùng lúc? | **Đã chốt 2026-12-28** <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 -->: có, 30 giây, chỉ vé truy cập (R-USER-39). Lý do xem lại: cookie vé làm mới là chung của mọi tab, hai tab làm mới cùng lúc hoặc mất một trả lời là cả họ bị thu hồi. Đánh đổi chủ chấp nhận: người cầm bản sao vé vừa bị thay có cùng 30 giây đó, nhưng chỉ được một vé truy cập ≤ 30 phút, không kéo dài được; đăng xuất, đổi mật khẩu, khoá tài khoản cắt ngay. Bản 1.2.x: không ân hạn |
| Q-USER-5 | Bản thiết kế ghi `AUTH_PASSWORD_WEAK` / `EMAIL_CHANNEL_MISSING` là `VALIDATION_ERROR` **422** | Bảng mã `bizcity_errors@1` §3 có `VALIDATION_ERROR` = **400**; đổi HTTP là major (R-ERR-1) ⇒ chuẩn giữ 400 |
| Q-USER-6 | Số bản thiết kế chưa nêu | `register.ip` 10 / giờ, `token.ip` 30 / 15 phút, mã xác nhận đăng ký 24 giờ, IPv6 gộp `/64`, email so sánh dạng `normEmail`; khoá tại bội số của ngưỡng; lần thử trong lúc tạm khoá không đếm; tài khoản khoá đúng mật khẩu không đặt lại bộ đếm; lý do riêng `AUTH_THROTTLED` cho bộ hãm IP / quên mật khẩu (bản thiết kế chỉ ghi `RATE_LIMITED`); cài đặt chỉ siết (lời mời ≤ 72 giờ, ngưỡng 3…5, mật khẩu ≥ 10) |
| Q-USER-7 | `password_set_at` rỗng mà không có `invited_at` (không xảy ra sau backfill) | xếp `invited` (không đăng nhập được, đặt mật khẩu bằng "đặt lại") |
| Q-USER-8 | Tên cờ ở `bizcity.authz.json` | `admin_visible` (khoá tệp dạng `snake_case` như `core_permissions`); trong mã TypeScript là `adminVisible` |
| Q-USER-9 | Kết quả `core.auth.change-password` | `LoginResult` (chứa `accessToken`, `refreshToken` như bản thiết kế, thêm hạn và người dùng) |
| Q-USER-10 | Id action xác nhận email khi tự đăng ký `open` | **Đã chốt 2026-12-05:** theo id của lõi `core.auth.signup.verify` ở `POST /api/v1/auth/signup/verify` (thay `register.verify` đã đề xuất); tới lúc xác nhận, tài khoản ở `invited` |

## 19. Lịch sử

- **1.3.0 (2026-12-28):** khoảng cho phép 30 giây cho vé làm mới vừa được thay, chỉ cấp vé truy cập (Q-USER-4 chốt lại; §11, R-USER-39); vé truy cập của phiên đã được thay còn dùng tới hết hạn của nó khi họ phiên còn sống (R-USER-19); đăng xuất / thu hồi theo họ, xếp hàng với làm mới (R-USER-21, R-USER-40); `refreshDecision` thêm `access_only`, vector + 10 ca, 3 đột biến. Hình trên dây không đổi. Hiện thực: open-backend PR #1098 (ADR-0027). <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 -->
- **1.2.1 (2026-12-05, patch):** vá theo chủ chốt sau khi lõi hiện thực 1.2.0. Id xác nhận đăng ký `core.auth.signup.verify` (Q-USER-10); bảng user meta `user_meta_values`; hai bộ hãm `change-password.user` + `stepup.user` (R-USER-36, vector `guess`, 2 đột biến mới, cột `auth_throttle.locked_until`); R-USER-30 che tham số `token` khỏi log, `invite.inspect` giữ GET; `token.ip` áp cho `signup.verify`; §16.5 cơ chế chuyển `users:write` ⇒ `users:read` / `roles:read` / `roles:write` (`risk: high`); §16.7 `core.apikeys.*` (R-USER-37…38); làm rõ `password_min_length` dùng chung và `lockout_threshold` chỉ siết 3…5. `bizcity_errors@1` 1.3.1 (chỉ lời mô tả). <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 -->
- **1.2.0 (2026-12-04):** mở rộng chuẩn trước (open-silk PHASE-003 · 50, Q-U-1…14 chủ chốt 2026-12-04). Thêm §10–§17: bộ action chuẩn `core.auth.*` (đăng nhập, làm mới, đăng xuất, `me`, đổi / quên / đặt lại mật khẩu, nhận lời mời, tự đăng ký theo cài đặt), `core.users.*`, `core.roles.*`; vé truy cập 30 phút + claim `ssn`, vé làm mới xoay có phát hiện dùng lại (thu hồi cả họ); mã một lần băm sha256 (mời 72 giờ, đặt lại 30 phút); chính sách mật khẩu ≥ 10 ký tự + chặn mật khẩu phổ biến, không luật thành phần; tạm khoá 5 lần ⇒ 15 phút gấp đôi tới 24 giờ; bộ hãm dùng chung; xác thực lại 10 phút; trạng thái suy ra; bảng `user_sessions`, `user_tokens`, `auth_throttle` + cột mới của `users`; quyền nền `users:read`, `roles:read`, `roles:write`; user meta `adminVisible`; R-USER-18…35; SC-USER-8 (app không tự mở route của lõi), SC-USER-9, SC-USER-10 (vector thuật toán + thử đột biến), SC-USER-11 (đề xuất). Lý do `AUTH_*`, `USER_EMAIL_TAKEN`, `EMAIL_CHANNEL_MISSING` ở `bizcity_errors@1` 1.3.0. Câu hỏi mở Q-USER-3…10 (§18). <!-- [2026-12-04 09:14 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2 -->
- **1.1.0 (2026-11-25):** chủ chỉ đạo "SSO để sau, một khuôn chung cho user · user meta · vai · phân quyền". Thêm khuôn bảng (§1, gồm `user_meta`), khai báo máy đọc `bizcity.authz.json` (§3) + `authzManifest()` ở nền, bộ kiểm `tools/users-check.mjs` (SC-USER-4..6), quy trình tạo người dùng tại app (§5), đo hiện trạng hai app (§7); SSO chuyển xuống §8. R-USER-7 nới: động từ nghiệp vụ tiếng Việt được, chỉ chặn trộn tiếng Anh. <!-- [2026-11-25 10:34 AM Johnny Chu - Chu Hoàng Anh] USERS-1 -->
- **1.0.0 (2026-11-25):** chủ duyệt; R-USER-12 theo Q-USER-1.
