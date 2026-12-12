# PHASE-006 — Business App Starter: mỗi app nghiệp vụ làm app sau dễ hơn

<!-- [2026-12-11 09:27 PM Johnny Chu - Chu Hoàng Anh] BAS-00 — PHASE-006 W0: Bizcity Business App Starter — kiểm kê, quyết định chờ chủ duyệt, gói việc -->

> **Áp dụng cho:** bizcity-platform (mẫu tài liệu, mở rộng bộ kiểm, chỉ mục thư viện) · opensilk-skills (`opensilk-init`, kit `opensilk.mjs plan`) · open-silk (mẫu UAR `templates/tarball-app`, `@bizcity/cli template`) · một repo pilot · Open-Setup (rollout sau pilot)
> **Trạng thái:** ◐ — BAS-00 xong ([10-KIEM-KE-BAS-00](10-KIEM-KE-BAS-00.md)); **Q-BAS-1…5 chủ duyệt 2026-12-11** ("đồng ý duyệt"); BAS-01 xong (chỉ mục beta.19 / beta.20, INDEX_STALE) <!-- [2026-12-11 09:33 PM Johnny Chu - Chu Hoàng Anh] BAS-01 — INDEX_STALE trong skill library-first -->
> **Nguồn yêu cầu:** `BIZCITY-BUSINESS-APP-STARTER-v1.md` (đề xuất của chủ, 2026-12-11; không chép vào repo). Tên gói, cổng, chỉ số, AT-01…16 lấy theo tài liệu đó; chỗ nào khác hiện trạng repo đã ghi ở kiểm kê.

## 0. Một câu

**Người làm nghiệp vụ chỉ mô tả bài toán; agent dùng tối đa năng lực đã có của OpenSilk / Open-Kế toán, chỉ viết phần nghiệp vụ khác biệt, và mỗi lần làm để lại thư viện tra cứu tốt hơn.** Small Core. Unlimited Business. Every contribution compounds.

Phase này **không** tạo chuẩn, registry, runtime, generator hay điểm Trust mới. Nó nối các thứ đã có thành một lối vào duy nhất cho repo nghiệp vụ:

| Đã có (dùng lại) | Vai trò trong Starter |
|---|---|
| `opensilk-skills/skills/opensilk-init` + `opensilk.mjs plan` (reuse / notYetAvailable / customWork) | **lối vào duy nhất** khi khởi tạo; Starter cài thêm bộ tài liệu, không dựng generator thứ hai |
| `docs/standard/BIZCITY-APP-SKELETON-v1.md`, `BIZCITY-CORE-FIRST-v1.md`, `BIZCITY-CAPABILITY-LEARNING-v1.md`, `BIZCITY-CODE-QUALITY-v1.md` §10, `BIZCITY-VERIFICATION-RUN-v1.md`, `docs/canon/LEAN-DUAL-TRUST-CANON.md` | canon; Starter chỉ hướng dẫn vận hành, không chép |
| `skills/library-first/SKILL.md`, `tools/library-agent.mjs`, `tools/symbol-inventory.mjs`, `library/` | tra năng lực theo bản ghim |
| `tools/agents-block.mjs`, `templates/loi-truoc/` | đồng bộ khối Core First / Library First vào AGENTS.md của app |
| `tools/capability-check.mjs`, `tools/standard-check.mjs`, `symbol-inventory advise`, `library-activity check-library`, LCQ, Evidence Ledger | máy kiểm — mở rộng, không viết checker thứ hai |
| open-silk `templates/tarball-app`, `@bizcity/cli template create / module new` | khung app chạy được trên UAR |

## 1. Quyết định đã chốt (2026-12-11 — Q-BAS-1…5, chủ dự án "đồng ý duyệt")

| Mã | Câu hỏi | Quyết định (đề xuất được duyệt nguyên văn) |
|---|---|---|
| Q-BAS-1 | Mã phase, mã gói | Phase **PHASE-006**, gói **BAS-00…06**, mã cổng theo tài liệu (INIT, DISCOVER, ARCH, LIBRARY, QUALITY, EVIDENCE, CLEANUP, PUBLISH), acceptance **BAS-AT-01…16**. Không tạo chuẩn `bizcity_*@1` mới: Starter là mẫu + hướng dẫn vận hành chuẩn có sẵn |
| Q-BAS-2 | Lối vào khởi tạo | **Mở rộng `opensilk-init`** (opensilk-skills) thay vì công cụ init mới: kit cài bộ tài liệu Starter (ghim SHA bizcity-platform), capability map lấy từ `opensilk.mjs plan` + `library-agent search` đúng bản ghim. Mẫu tài liệu đặt ở `bizcity-platform/templates/business-app-starter/` (nguồn duy nhất) |
| Q-BAS-3 | Pilot | Repo mới tạo từ `templates/tarball-app` qua `opensilk-init`, vertical slice **"điều chuyển hàng giữa hai cửa hàng"** (ví dụ §6 của tài liệu) — để chạy được AT-01 / AT-02 (init repo trống, init lại không ghi đè). Số tiền / giá vốn: Open-Kế toán là chủ; pilot chỉ gửi chứng từ theo hợp đồng |
| Q-BAS-4 | Chỉ mục thư viện cho bản ghim mới | **Làm ngay (BAS-01)** bằng công cụ có sẵn: catchup open-silk **0.8.0-beta.19, 0.8.0-beta.20** (chỉ mục đang dừng ở beta.18); thêm nhận diện `INDEX_STALE` khi bản ghim chưa có chỉ mục. **Mở rộng allowlist** (`@bizcity/platform`, `@bizcity/server`, `@bizcity/web-shell`, `@bizcity/cli`) là quyết định riêng theo Q-LCL-4 / ADR-0003 — đề xuất làm sau, từng gói, khi có lối `exports` xác định |
| Q-BAS-5 | Nấc cổng máy | Mọi cổng mới **advisory** (báo, không chặn) trong pilot; trình chủ nâng enforced sau khi có số liệu pilot. Không làm chậm open-ketoan PHASE-045 / 046 hay bản phát hành đang chạy |

## 2. Việc theo gói (theo cổng thoát, không hẹn thời lượng)

| Gói | Repo chủ trì | Việc | Cổng thoát | Trạng thái |
|---|---|---|---|---|
| BAS-00 | bizcity-platform | kiểm kê chuẩn, công cụ, lối khởi tạo đang có; khoảng trống; quyết định | chủ duyệt Q-BAS-1…5 | ✔ #138; duyệt 2026-12-11 |
| BAS-01 | bizcity-platform | catchup chỉ mục open-silk beta.19 / beta.20 (`symbol-inventory` release / catchup, `library-agent build`); `library-agent search --release <bản không có>` trả `INDEX_STALE` + bản gần nhất, không im lặng dùng bản cũ | `symbol-inventory index --check` + `library-agent check` ĐẠT; ca INDEX_STALE có test | ✔ open-silk 0.8.0-beta.19 (608 symbol, không đổi) và 0.8.0-beta.20 (640, thêm 32 — `@bizcity/testing/conformance`) qua `symbol-inventory catchup`; `library-agent search` báo `INDEX_STALE` (mã 3, JSON, bản cũ gần nhất), self-test có vector, đột biến đỏ; skill library-first ghi cách xử lý |
| BAS-02 | bizcity-platform | `templates/business-app-starter/`: AGENTS.md (khối chung qua `agents-block.mjs`), CLAUDE.md trỏ AGENTS, `docs/00-CANON.md`, `docs/BUSINESS-SPEC.md` (phiếu cho người không kỹ thuật: ví dụ đầu vào / đầu ra), `docs/CAPABILITY-MAP.md`, `docs/ACCEPTANCE.md`, mẫu PR, README | `standard-check`, `agents-block --check` ĐẠT; người không kỹ thuật điền được phiếu mẫu (BAS-AT-16) | ✔ [`templates/business-app-starter/`](../../../templates/business-app-starter/README.md): README, AGENTS.md (khối chung nguyên văn), CLAUDE.md trỏ AGENTS, `docs/BUSINESS-SPEC.md` (ví dụ có số, ngoại lệ, chưa rõ thì ghi "chưa rõ"), `docs/00-CANON.md` (năm câu APP-SKELETON), `docs/CAPABILITY-MAP.md` (REUSE / ADAPT / A / B / C, OK / INDEX_STALE / NOT_FOUND), `docs/ACCEPTANCE.md`, mẫu PR = mẫu chung + phần nghiệp vụ; `agents-block --repo templates/business-app-starter` ĐẠT. BAS-AT-16 (người không kỹ thuật tự điền) **chờ thử ở pilot BAS-05** |
| BAS-03 | opensilk-skills | `opensilk-init` cài Starter (ghim SHA), không ghi đè nội dung có sẵn; capability map sinh từ `opensilk.mjs plan` + tra thư viện đúng bản ghim, mỗi dòng có query / release / locator hoặc lý do fallback | BAS-AT-01, 02, 04, 05 | ✔ `opensilk.mjs starter` ở bốn kit (agent #16, accounting #17, crm #16, erp #16) + skill mirror opensilk-skills #16: nguồn ghim `bizcity-platform` @ `ac67df90`; chép bộ mẫu, **không ghi đè** (AT-01, AT-02); map điền sẵn từ `plan` dạng ứng viên chưa quyết; `INDEX_STALE` khi bản lõi ghim chưa có chỉ mục (AT-04 — kit ghim v0.7.0 ⇒ báo thật). Test kit 13/13, đột biến đỏ; chạy thật `fetch` → `starter` → chạy lại → `verify` ĐẠT. AT-05 (synonym), AT-13 (prompt injection là dữ liệu) dùng `library-agent` có sẵn — kiểm ở pilot |
| BAS-04 | bizcity-platform | mở rộng `capability-check` (độ đủ của CAPABILITY-MAP: không ô trống, `BLOCKED` / `UNKNOWN` không tính đạt, `NOT_APPLICABLE` có lý do) + fixture âm; nối cổng INIT / DISCOVER / LIBRARY ở nấc advisory | self-test có ca âm; chạy được trên repo pilot | ✔ `capability-check` có **SC-CLL-MAP** (advisory, chỉ `warn`): repo app dùng Starter — cột đủ, quyết định REUSE / ADAPT / A / B / C, câu tra + bản ghim + chỉ mục (trừ hàng C), NOT_APPLICABLE có lý do, BLOCKED / UNKNOWN bị nhắc, hàng `<vd:` bị nhắc; chạy cả khi CLL coi repo là `out` (Starter cài trước khi thêm gói lõi). `--self-test`: 1 bảng đúng + 8 đột biến, mức luôn warn; chuẩn CLL §8 thêm dòng. Thử trên app cài từ kit: 4 cảnh báo "chưa quyết" đúng như map ứng viên |
| BAS-05 | repo pilot | vertical slice điều chuyển hàng: oracle số lượng tính tay (A 20 → 12 → B nhận 6 → trả 2 → A 14, B 6, đang chuyển 0; tổng 20; lặp request không đổi; khác đơn vị bị từ chối), REUSE API thật đúng bản ghim, evidence `bizcity_verification_run@1`, đo LCQ / LOC, ghi search miss vào EVAL | BAS-AT-03, 06…13, 15; báo cáo PR / SHA / run_id / capability đã dùng / chưa dùng được | ◐ chủ dự án 11/12: repo công khai + nâng kit lên beta.20 trước. Đã có: bốn kit ghim lõi `0.8.0-beta.20` + peer dependencies (agent #17 / #18, accounting #18 / #19, crm #17 / #18, erp #17 / #18); repo [opensilk-pilot-dieu-chuyen](https://github.com/hoanganh8389/opensilk-pilot) (đăng ký opensilk-growth #50, audit 100/100): khung tarball-app chạy trên lõi beta.20 (migrate 27, install, ping 200), Starter cài bằng kit erp, CAPABILITY-MAP có kết quả tra thật (#1). **Lát điều chuyển xong** (pilot #3): module `dieu-chuyen` trên Runner, chứng từ `transfer` REUSE `@bizcity/contracts`, idempotency + RLS của lõi; lượt `20261211T154035615Z-0c31d447216c51dd` PASS 6/6 (cây sạch, `verification-run-check` HỢP LỆ); smoke READY; đột biến bắt được (2 ca sống sót ⇒ đã thêm phép thử); 3 quan sát CLL. Còn: LCQ chưa cấu hình, phép thử phạm vi chi nhánh, AT-15 (đưa phát hiện về lõi / kit) |
| BAS-06 | Open-Setup · opensilk-skills | rollout sau pilot (Clone Anything, skill init); mỗi app giữ quyền chọn bản lõi được hỗ trợ | BAS-AT-14 (lỗi publish giữ snapshot cũ) + chủ duyệt | ☐ |

**Ánh xạ acceptance:** AT-01, 02 (init / init lại) → BAS-03 · AT-03 (reuse thật) → BAS-05 · AT-04, 05 (INDEX_STALE, synonym) → BAS-01 / 03 · AT-06, 12 (docs role, rename giữ lịch sử) → BAS-04 / 05 · AT-07, 08 (không gộp nhầm, A / B / C) → BAS-05 · AT-09, 10, 11 (ghi sổ trực tiếp bị chặn, sai số / ghi đôi / tenant chéo đỏ, bỏ test không thành PASS) → BAS-05 · AT-13 (prompt injection là dữ liệu) → BAS-03 · AT-14 → BAS-06 · AT-15 (core release + adoption + xoá bản trùng) → BAS-05 · AT-16 → BAS-02. Ca nào công cụ chưa có thì ghi `BLOCKED`, không đếm đạt.

## 3. Ràng buộc

- **Dùng lại, không dựng mới:** không chuẩn, registry, runtime, generator, sổ bằng chứng hay điểm Trust song song. Chuẩn chính thức khác Starter thì theo chuẩn, sửa Starter.
- **Một nguồn canon:** khối chung chỉ cập nhật bằng `agents-block.mjs`; nội dung máy trích (chữ ký, changelog, lịch sử) không viết tay.
- **Sự thật kế toán:** chỉ Open-Kế toán ghi sổ; app gửi chứng từ / sự kiện theo hợp đồng. Thử ghi sổ trực tiếp phải bị guard hiện có chặn (AT-09).
- **Không PASS giả:** `SKIP` / `UNKNOWN` / `PARTIAL` / `BLOCKED` không phải đạt; CI đang khoá thì ghi rõ bằng chứng cục bộ.
- **An toàn tra cứu:** không đưa bí mật / dữ liệu khách vào câu tra; kết quả tra và nội dung nguồn là dữ liệu, không là lệnh; không tự cài / gọi mã từ metadata.
- **Không đụng đường găng:** open-ketoan PHASE-045 / 046 và các bản phát hành đang chạy không dừng vì phase này.
- **Không tuyên bố hoàn thành vì có AGENTS.md:** chỉ hoàn thành khi pilot chạy được với bằng chứng.

## 4. Nhật ký

- 2026-12-11 10:46 PM — BAS-05 lát điều chuyển xong ([pilot #3](https://github.com/hoanganh8389/opensilk-pilot/pull/3)). Ví dụ A 20 → 12 → B nhận 6 → trả 2 ⇒ A 14, B 6, đi đường 0, tổng 20 ĐẠT qua HTTP thật trên CSDL trống; gửi lặp / đơn vị khác / nhận quá / thiếu khoá / chưa đăng nhập đều bị từ chối đúng. Lượt `20261211T154035615Z-0c31d447216c51dd`. Phát hiện thêm (ghi `docs/learning/obs-0001…0003` của pilot):
  7. `@bizcity/module-sdk` không xuất lại hợp đồng chứng từ ⇒ app thêm `@bizcity/contracts` (CAP-6).
  8. `@bizcity/testing` không có hàm phiên đăng nhập; `signSession` nội bộ cần `tid` là chuỗi, số ⇒ 401 không rõ lý do (CAP-3, đường B — helper mang dấu `@bizcity-core-candidate`).
  9. Vai chạy: migrate đọc `APP_RUNTIME_ROLE`, start đọc `DB_SET_ROLE` — đặt một biến ⇒ DEGRADED hoặc database fail; khung tarball-app không nói. Chưa có bộ ghi `bizcity_verification_run@1` cho app (pilot tự viết 45 dòng).
  10. Idempotency-Key phải 8–128 ký tự — đúng, nhưng chỉ biết khi chạy (thêm vào skill / mẫu test).
- 2026-12-11 10:10 PM — BAS-05 đang làm. Phát hiện của pilot (đúng mục đích pilot — mỗi cái là một việc dùng lại / sửa nguồn):
  1. open-silk `templates/tarball-app/package.json` ở tag beta.20 vẫn ghim lõi **beta.6** (test của lõi đóng gói lại lõi hiện tại nên không lộ) — người chép mẫu nhận lõi cũ ⇒ ghi LOI-DA-GAP open-silk.
  2. Kit: `peers` của `@bizcity/server` / `module-sdk` thiếu `pg`, `zod` của platform (bao đóng) ⇒ đã sửa ở bốn kit.
  3. `starter` chép README của bộ mẫu thành README của app ⇒ sửa kit: không chép `README.md` của mẫu.
  4. Tra thư viện trượt: "khoá gửi lặp" (tiếng Việt của idempotency), "lô hạn dùng" / "lot expiry" ⇒ đưa vào EVAL của `library-agent`.
  5. Kit erp: nhu cầu `inventory`, `accounting-integration` không kéo `@bizcity/server` / `module-sdk` (năng lực open-ketoan) — app trên Runner phải tự thêm.
  6. `capability-check --repo <đường tương đối>` cắt sai chữ ở dòng "ghim lõi ở …" (lỗi hiển thị có sẵn).
- 2026-12-11 09:48 PM — BAS-04 xong: SC-CLL-MAP (advisory) trong `capability-check`. Tiếp: BAS-05 pilot — cần chọn repo pilot (Q-BAS-3: repo mới từ `templates/tarball-app` qua `opensilk-init`).
- 2026-12-11 09:45 PM — BAS-03 xong: `opensilk.mjs starter` ở bốn kit + skill. Phát hiện bên lề: bốn kit còn ghim lõi open-silk v0.7.0 (lõi đã tới 0.8.0-beta.20) — nâng bản lõi cho kit là việc riêng, cần chủ duyệt. Tiếp: BAS-04 (độ đủ CAPABILITY-MAP trong `capability-check`, advisory).
- 2026-12-11 09:36 PM — BAS-02 xong: mẫu tài liệu `templates/business-app-starter/`; khối chung chèn nguyên văn, `agents-block` kiểm khớp. Tiếp: BAS-03 (opensilk-init cài mẫu).
- 2026-12-11 09:33 PM — Chủ dự án "đồng ý duyệt" Q-BAS-1…5. BAS-01 xong: chỉ mục open-silk tới 0.8.0-beta.20; `INDEX_STALE` trong `library-agent search` và skill library-first.
- 2026-12-11 21:27 — BAS-00: chủ dự án giao tài liệu Starter ("nghiên cứu và update yêu cầu tài liệu này vào việc kế tiếp"). Kiểm kê trên `origin/main` ([10-KIEM-KE-BAS-00](10-KIEM-KE-BAS-00.md)); đề xuất Q-BAS-1…5, chờ chủ duyệt.
- 2026-12-12 03:13 PM — Phát hiện pilot đã xử lý: 5 (opensilk-erp-kit #20: `inventory` kéo `server` / `module-sdk`), 6 (bizcity-platform #155: `capability-check --repo` đường tương đối), 9 và 10 (open-silk #675: README mẫu nêu hai biến vai chạy và độ dài Idempotency-Key). Còn mở, thuộc mã lõi: 7 (`module-sdk` không xuất lại hợp đồng chứng từ) và 8 (`@bizcity/testing` thiếu hàm phiên đăng nhập).
- 2026-12-12 03:25 PM — Phát hiện 7 xong (open-silk #676, chủ dự án duyệt): `@bizcity/module-sdk` xuất lại hợp đồng chứng từ; vào app từ bản phát hành kế tiếp. Còn mở: 8.
- 2026-12-12 06:43 PM — Repo pilot đổi tên thành [opensilk-pilot](https://github.com/hoanganh8389/opensilk-pilot) (chủ: "đặt tên gọn thôi"). GitHub tự chuyển hướng đường cũ; mã quan sát và lượt bằng chứng đã ghi giữ nguyên tên cũ.
