# ADR-0009: Configure Once, Use Everywhere — chế độ Standalone và Connected ERP

<!-- [2026-12-27 12:06 AM Johnny Chu - Chu Hoàng Anh] CONFIGURE-ONCE — đề xuất theo brief "BIZCITY — CONFIGURE ONCE, USE EVERYWHERE" của chủ 2026-12-27; hiện trạng từ bản audit có ghim SHA (mục Nguồn) -->

**Trạng thái:** **Đã duyệt** (chủ 2026-12-27, đồng ý Q-CO-1…4) · **Ngày:** 2026-12-27 · **Mức:** K2 (đổi chủ cấp quyền và chủ tổ chức của mọi app đã nối Open Kế toán; sửa câu chữ của `bizcity_identity@1` R-IDENT-4 và `bizcity_spine@1` §2) · **Liên quan:** [ADR-0001 spine xuyên app](ADR-0001-spine-xuyen-app.md), chuẩn [IDENTITY](../standard/BIZCITY-IDENTITY-v1.md), [USERS-ROLES](../standard/BIZCITY-USERS-ROLES-v1.md), [VERIFICATION-RUN](../standard/BIZCITY-VERIFICATION-RUN-v1.md); open-silk issue #1007 (SSO dùng chung, lane R)

## Bối cảnh

Brief của chủ yêu cầu: doanh nghiệp tạo người dùng, phân quyền, khai cơ cấu tổ chức, phân công trách nhiệm và workspace **một lần** ở Open Kế toán; mọi app đã nối (Open Kiot, Open Cake, Open POS, app sau này) tự kế thừa và thi hành, không cấu hình lại. Chỉ có SSO thì chưa đạt.

Hiện trạng đọc ở origin/main (open-silk 29d8207f, open-ketoan 905ddad0f, bizcity-platform 8a518e0, open-kiot c1e3a50, open-pos 104b3075, open-cake 3b254a0):

1. **Chuẩn đang nói ngược brief.** `bizcity_identity@1` (1.1.0) dòng 19 và R-IDENT-4: app "tìm / tạo người dùng cục bộ", "cấp thêm quyền là việc của quản trị app". `bizcity_spine@1` §2 coi WordPress là chủ khoá `sub`. Không câu nào cho Open Kế toán quyền cấp vai, phạm vi hay workspace cho app khác.
2. **Lõi đã có phần lớn bộ máy**, chưa có đường nối xuyên app: `core.auth.*`, `core.users.*`, `core.roles.*`, `user_role_assignments` có phạm vi, `authz_version`, workspace (ADR-0024 của open-silk: `defineDesk`, `defineDuty`, `bindSeat`, `workspaceWhere`), `data_authority` + changefeed cho trục danh mục. Sự kiện `core.user.locked`, `core.role.assigned/revoked` có trong outbox nhưng chỉ mang `userId` cục bộ, không mang `sub`, và không app nào nghe.
3. **SSO đang có hai bản riêng**: open-ketoan `wp-sso.ts` và open-cake; bản của Cake khớp theo email, không lưu `external_sub`. Lõi chưa có handler dùng chung (#1007).
4. **Hai mô hình đơn vị tổ chức**: DM16 `branches` (bigint, `uid` dạng `cn_…`) ở open-ketoan và `cc_org_units` (ULID) ở lõi; `user_role_assignments.scope_id` là bigint. Lõi chỉ đọc `auth.branchScope`, chỉ open-ketoan điền.
5. **Chưa có cờ Connected cho trục quản trị**: `data_authority` mới áp cho danh mục.

<!-- [2026-12-27 09:35 AM Johnny Chu - Chu Hoàng Anh] CONFIGURE-ONCE — chủ duyệt bốn đề xuất Q-CO-1…4 và yêu cầu phương án app chạy được một mình hoặc nối WP + Kế toán -->

## Quyết định

1. **Hai chế độ cho mỗi app, khai theo trục.** *Standalone*: app là chủ mọi trục (như hôm nay). *Connected ERP*: với từng trục trong bảng dưới, app ghi chủ = Open Kế toán vào `data_authority` (mở rộng từ danh mục sang trục quản trị). Đổi chế độ là một lần chuyển có biên nhận, đối soát và đường lùi (mục 8), không phải sửa cấu hình rải rác.
2. **Tách "ai là bạn" khỏi "bạn được làm gì".** WordPress (hoặc nhà cấp danh tính sau này) vẫn **xác thực** và giữ khoá `sub` (spine §2 giữ nguyên). Ở Connected ERP, Open Kế toán là **chủ quản trị**: trạng thái tài khoản nghiệp vụ, quyền vào app, gán vai, phạm vi dữ liệu, workspace. Sửa R-IDENT-4: "cấp thêm quyền là việc của **chủ quản trị của trục** (app khi Standalone, Open Kế toán khi Connected)".
3. **App định nghĩa quyền, Open Kế toán cấp quyền.** Mỗi app công bố `bizcity.authz.json` (quyền, vai mẫu). Open Kế toán nạp manifest đã xác thực của app đã nối vào HT12 (registry quyền ngoại) để quản trị gán vai theo app. Quyền của phiên ở app = ma trận vai cục bộ ∩ quyền được cấp (giữ luật "vé là trần").
4. **Một mô hình đơn vị.** Định danh xuyên app của chi nhánh / cửa hàng / kho là `uid` DM16 (chuỗi ổn định). Bigint cục bộ, ULID và WordPress blog id là khoá cục bộ, ánh xạ một chiều về `uid` qua bảng ánh xạ có bằng chứng; không app nào tự sinh định danh xuyên app. Quầy là đơn vị của app, gắn `uid` chi nhánh.
5. **Lan truyền bằng sự kiện có sẵn, bổ sung `sub` và phiên bản.** Dùng outbox/inbox + Sync của lõi. Sự kiện quản trị mang `sub`, `authz_version` (tăng đơn điệu theo người dùng), thời điểm hiệu lực. App áp theo thứ tự phiên bản, bỏ bản cũ hơn, idempotent theo `(sub, version)`. Sự kiện cần có (rà sự kiện đã có trước khi khai mới): user locked/unlocked/activated, role assigned/revoked, scope changed, org changed, seat assigned/revoked, app access granted/revoked.
6. **Thi hành ở máy chủ, đóng khi không chắc.** Phiên mang `authz_version`; yêu cầu thấy phiên bản cũ hơn bản đã nhận ⇒ từ chối và buộc làm mới. Không xác định được phạm vi ⇒ không có quyền (fail-closed). Khoá / thu hồi ở Open Kế toán phải có hiệu lực ở app trong một giới hạn **được công bố và đo** (p50/p95 trong scoreboard), không chỉ tuyên bố.
7. **Lõi dùng chung, không chép.** Handler SSO, điền `branchScope` từ gán vai, bộ nghe sự kiện quản trị mẫu là việc của open-silk (lane R / T theo LANES). App chỉ gắn. Không app nào dựng bảng người dùng, vai, đơn vị hay workspace thứ hai.
8. **Chuyển Standalone → Connected (UC-09)** theo khuôn cắt chuyển đã dùng ở open-kiot SR-K4: ánh xạ `sub` cho người dùng có sẵn (lô có biên nhận, chạy lại không tạo trùng), đối chiếu vai cục bộ với vai được cấp (báo lệch trước khi bật), bật theo đơn vị, lùi được.
9. **Nghiệm thu bằng lượt chạy máy.** Mỗi UC-01…UC-10 là một test xuyên app chạy trên môi trường tích hợp; chỉ tính đạt khi có biên nhận `bizcity_verification_run@1` (provenance machine, PASS). Điểm Configure Once (10 trụ × 10) đặt trong scoreboard hiện có của open-ba, không dựng bảng mới; trụ nào không có bằng chứng ghi UNKNOWN.

### Bảng thẩm quyền

| Trục | Standalone | Connected ERP | Cơ chế hiện có | Thiếu |
|---|---|---|---|---|
| Danh tính (xác thực, `sub`) | WordPress / app | WordPress | vé WP-SSO; `users.external_sub` | handler lõi (#1007); Cake bỏ khớp email |
| Trạng thái tài khoản nghiệp vụ | app | Open Kế toán | `core.user.locked` trong outbox | sự kiện mang `sub`; bộ nghe ở app |
| Quyền vào app | app | Open Kế toán | không có | CREATE ở open-ketoan + kiểm khi SSO |
| Gán vai | app (`core.roles.*`) | Open Kế toán (HT12), app định nghĩa vai | HT12 chỉ cho quyền của okt | registry quyền ngoại; `core.role.*` mang `sub` |
| Tổ chức, chi nhánh, kho | app | Open Kế toán (DM16) | changefeed `branches` | trục kho; một mô hình id (C-SR-3) |
| Quầy | app | app, gắn `uid` chi nhánh | `kiot_quay.chi_nhanh` | dùng `uid` thay mã |
| Phạm vi dữ liệu | app | Open Kế toán | chỉ okt điền `branchScope` | lõi điền (C-SR-4) |
| Workspace / ghế | app | Open Kế toán giao, app thi hành | workspace của lõi; okt đã bật | giao ghế xuyên app |
| Dữ liệu chủ | app (`local`) | Open Kế toán | `data_authority` + changefeed | giá, kho |
| Store Day, ghi sổ | không ghi sổ | Accounting Kernel của Open Kế toán | cổng Store Day | phía app gửi chứng từ (open-kiot K1–K11) |

## Một app, hai cách cài (chủ 2026-12-27)

Chủ yêu cầu: app (Open Kiot đầu tiên) **cài một mình vẫn chạy đủ**, và khi nối WordPress thì **quyền theo API đồng bộ vào Open Kế toán**. Hai cách cài dùng chung một mã, khác nhau ở cấu hình `bizcity.<app>.connection` (một khoá cài đặt của lõi, không bảng riêng):

| Việc | Cài một mình (Standalone) | Nối WP + Open Kế toán (Connected ERP) |
|---|---|---|
| Đăng nhập | email + mật khẩu của app (`core.auth.*`), màn đăng nhập của lõi | vé WordPress qua handler SSO của lõi (#1007); màn đăng nhập hiện nút "Đăng nhập bằng WordPress"; mật khẩu cục bộ chỉ còn cho tài khoản cứu hộ |
| Tạo người dùng, gán vai | quản trị app (`core.users.*`, `core.roles.*`) | Open Kế toán cấp qua API đồng bộ; app **từ chối** ghi tay vào trục đã giao (409 `AXIS_MANAGED_BY_ERP`) |
| Nhận quyền | — | app nhận lệnh cấp quyền (`sub`, `authz_version`, vai, phạm vi `uid` chi nhánh) qua cửa nhận có chữ ký; áp idempotent theo `(sub, version)`, bỏ bản cũ hơn |
| Người dùng chưa từng được cấp | — | không có quyền (fail-closed), dù vé WP hợp lệ |
| Chuyển chế độ | — | theo khuôn cắt chuyển SR-K4: ánh xạ `sub`, báo lệch vai, bật theo trục, lùi được |

Trục chưa giao cho Open Kế toán vẫn do app quản (bật theo trục, Q-CO-4). Cửa nhận quyền phía app là bản tạm cho tới khi lõi có bộ nghe sự kiện quản trị (CO-3); khi lõi có, app chuyển sang bộ nghe của lõi, không giữ hai đường.

## Hệ quả

- Sửa câu chữ `bizcity_identity@1` (R-IDENT-4, bảng vai trò dòng 19) và thêm khuôn `bizcity_authz_manifest@1` tách tệp; chốt `bizcity_authorization@1` (đang draft) trước khi Open Kế toán làm chủ cấp quyền.
- App không còn được coi là tích hợp xong khi người dùng phải tạo tài khoản, gán vai, khai phạm vi hay giao workspace lần hai ở app đó (release gate của brief).
- Thêm việc cho lõi: #1007 (SSO), C-SR-3/4 (đơn vị, phạm vi), sự kiện quản trị mang `sub`, mở rộng `data_authority`. Đây là việc của lane R / T; ADR này không làm thay.

## Lộ trình theo lane (đề xuất)

| Đợt | Việc | Repo / lane | Phụ thuộc |
|---|---|---|---|
| CO-0 | ✅ Duyệt ADR này (2026-12-27) + sửa IDENTITY / chốt AUTHORIZATION | bizcity-platform | chủ |
| CO-1 | Handler SSO dùng chung, quyền vé ∩ ma trận | open-silk, lane R (#1007) | CO-0 |
| CO-2 | Một mô hình đơn vị + lõi điền `branchScope` | open-silk, lane R × T | CO-0 |
| CO-3 | Sự kiện quản trị mang `sub` + `authz_version`; bộ nghe mẫu; `data_authority` cho trục quản trị | open-silk, lane T | CO-2 |
| CO-4 | Registry quyền ngoại + quyền vào app + phát sự kiện | open-ketoan | CO-3 |
| CO-5 | App gắn: Kiot, Cake (lên lõi mới, bỏ SSO riêng), POS qua bridge | open-kiot, open-cake, open-pos | CO-1…CO-4 |
| CO-6 | Test xuyên app UC-01…UC-10 + điểm Configure Once | open-ba + từng app | CO-5 |

## Câu hỏi cho chủ (đã trả lời 2026-12-27: đồng ý cả bốn đề xuất)

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| Q-CO-1 | Ở Connected ERP, WordPress giữ việc xác thực và khoá `sub`, Open Kế toán giữ quản trị (mục 2) — hay Open Kế toán làm luôn nhà cấp danh tính? | tách như mục 2: không phải đổi plugin WP, không phải chuyển mật khẩu |
| Q-CO-2 | Định danh đơn vị xuyên app là `uid` DM16? | có |
| Q-CO-3 | Giới hạn hiệu lực khi khoá / thu hồi công bố bao nhiêu? | ≤ 60 giây p95, đo bằng test UC-05 |
| Q-CO-4 | Bật Connected theo trục hay cả gói? | theo trục, mỗi trục một lần chuyển có biên nhận |

## Nguồn

Bản audit chi tiết có ghim `repo@SHA:đường:dòng` và nhãn CODE / CONTRACT / TEST-EXISTS / UNKNOWN cho từng kết luận (nghiên cứu ngày 2026-12-27, đọc origin/main các repo nêu ở Bối cảnh); open-kiot `docs/research/11-seamless-replacement.md` (khoảng trống C-SR-1…7, K1…K11).
