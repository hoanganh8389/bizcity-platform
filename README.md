# bizcity-platform — open-platform: chuẩn nền và bộ kiểm của Bizcity Open

<!-- [2026-12-19 05:44 PM Johnny Chu - Chu Hoàng Anh] EXP — chủ 2026-12-19: hero experience-first, sinh từ opensilk-growth brand/messaging.json › silkExperience (opensilk-growth#67); KILL SAAS NOW xuống một liên kết ở footer -->
<!-- opensilk:campaign:start -->
## AI HAS INTELLIGENCE. SILKS GIVE IT EXPERIENCE.

**Open Backend is an open-source backend for developers and AI agents. Silk is its signature innovation: real-world business expertise and engineering experience accumulated into reusable Silks, so any AI model can inherit what others have already learned.**

Real businesses. Real problems. Real experience.

Explore [Open-Kế Toán — an accounting and ERP repository with a growing Silk library](https://github.com/hoanganh8389/open-ketoan/tree/main/docs/silk):

**Business Silks — Real business expertise**

- [FEFO inventory](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/silk/inventory.fefo-picking.silk.md) — Pick stock by earliest expiry.
- [Debt reconciliation](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/silk/accounting.debt-reconciliation.silk.md) — Match payments, documents and accounting balances.
- [Stock replenishment](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/silk/inventory.replenishment-transfer.silk.md) — Calculate store replenishment needs without duplicate transfer requests.

**Trust Silks — Real engineering experience**

- [Authorization](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/silk/trust.action-authorization.silk.md) — Reject unauthorized actions without changing data.
- [Worker isolation](https://github.com/hoanganh8389/open-backend/blob/main/docs/silk/trust.worker-isolation.silk.md) — Learn how to isolate worker failures and resume durable work.

**More projects. More Silks. More experience to inherit.**

### Three Less. More Expertise.

- **Less Rebuilding** — Inherit the ERP core and frameworks.
- **Less Rewriting** — Reuse existing capabilities.
- **Less Rediscovery** — Inherit real-world expertise.

**Agent Less. Build More.**
<!-- opensilk:campaign:end -->

<!-- [2026-11-27 11:03 PM Johnny Chu - Chu Hoàng Anh] NC-003 — chủ chốt Q-CORE-1…4: ba vai, ba repo; repo này là open-platform -->
> **Vai (canon R-CANON-17):** repo này là **open-platform** — luật kỹ thuật ([`docs/standard/`](docs/standard/README.md)), schema hợp đồng nền máy đọc ([`schema/`](schema/)), bộ kiểm ([`tools/`](tools/)), nghiên cứu ([`docs/research/`](docs/research/)). Repo **không còn mã chạy**.

<!-- [2026-11-27 11:31 PM Johnny Chu - Chu Hoàng Anh] NC-003 C2 — mã lõi đã dời sang open-core -->
> **Mã lõi `@bizcity/platform`, `@bizcity/contracts` (và các gói `@bizcity/*` về sau) ở repo [open-core](https://github.com/hoanganh8389/open-core)** — dời ở bước C2 của [NC-003](docs/research/NC-003-TACH-OPEN-CORE.md) bằng `git subtree`, giữ lịch sử; phát hành từ **0.3.0**. Bản 0.2.0 cũ vẫn tải được ở [Release v0.2.0](https://github.com/hoanganh8389/bizcity-platform/releases/tag/v0.2.0). Cấp instance: [bizcity-open-setup](https://github.com/hoanganh8389/bizcity-open-setup).

## Chuẩn xuyên app

- **[Bản đồ chuẩn nền](docs/standard/README.md)** (`bizcity_standard_map@1` 1.0.0, chủ duyệt 2026-11-25) — bốn trục dữ liệu (master data, chứng từ, khách 360, người dùng) + mười ba trụ cột kỹ thuật (khuôn repo, API, người dùng–vai, bảo mật, quan sát, đệm, kiểm thử, phát hành, giao diện, nhiều CSDL, Hub, tri thức, nghiệm thu · bàn giao); mỗi trụ cột một tệp chuẩn, một bản mẫu đang chạy, một phép kiểm. Bức tranh toàn hệ: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Sổ máy đọc: `docs/standard/standards.json`. Kiểm: `node tools/standard-check.mjs` (sổ chuẩn) · `--repo <thư mục>` (khuôn một repo, mức S0–S3) · `node tools/users-check.mjs --repo <thư mục>` (khuôn người dùng · vai · quyền, tệp `bizcity.authz.json` <!-- [2026-11-25 10:34 AM Johnny Chu - Chu Hoàng Anh] USERS-1 -->). <!-- [2026-11-24 11:48 PM Johnny Chu - Chu Hoàng Anh] STD-1 -->

- **[`bizcity_spine@1`](docs/standard/BIZCITY-SPINE-v1.md)** — định danh và danh mục chuẩn (item, ĐVT, chi nhánh, đối tượng, khách, chứng từ, tenant, người dùng), tự đứng + đồng bộ. Mã app viết bằng gì cũng được; hình trên dây phải giống nhau. Máy đọc: `schema/spine/`. Kiểm: `node tools/spine-check.mjs` (vector) · `--manifest <bizcity.app.json>` (repo app). [ADR-0001](docs/adr/ADR-0001-spine-xuyen-app.md).
- **Bộ kiểm tương thích** — lane MANIFEST `node tools/spine-check.mjs` · lane CONTRACT (hộp đen) `node tools/spine-contract.mjs --target <url> --api-key <khoá> --profile ledger [--allow-write]`; kết quả theo [`bizcity_conformance_report@1`](docs/standard/BIZCITY-CONFORMANCE-REPORT-v1.md). Hợp đồng kèm: [`bizcity_identity@1`](docs/standard/BIZCITY-IDENTITY-v1.md) (người dùng + SSO từ WordPress), [`bizcity_knowledge@1`](docs/standard/BIZCITY-KNOWLEDGE-v1.md) (công cụ tri thức chỉ đọc cho Twin Brain). <!-- [2026-11-24 08:40 PM Johnny Chu - Chu Hoàng Anh] SPINE-4 --> <!-- [2026-11-24 05:08 PM Johnny Chu - Chu Hoàng Anh] SPINE-1 -->

## Chiến lược và chỉ số

<!-- [2026-12-05 02:58 PM Johnny Chu - Chu Hoàng Anh] SCOREBOARD-0.1 -->
- **[Chiến lược Agent-Centric](docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md)** (0.1.0, chủ giao 2026-12-05) — tầm nhìn *The default foundation for AI-built business applications*, sứ mệnh, Zero Friction tám cấp, Business Registry, Growth Flywheel, SEO ba chiều (tìm kiếm · người dùng · agent), lộ trình D0–D365.
- **[Bảng chỉ số áp dụng](docs/standard/BIZCITY-ADOPTION-SCOREBOARD-v1.md)** (`bizcity_adoption_scoreboard@1` 0.1.0-draft) — 59 chỉ số máy đọc ở [`docs/standard/metrics/opensilk-agent-adoption.json`](docs/standard/metrics/opensilk-agent-adoption.json); mục tiêu là đề xuất R&D, baseline chưa đo; bảng công khai ở opensilk-growth. Kiểm: `node tools/scoreboard-check.mjs`.

## Kế hoạch và luật

- Kế hoạch P0–P7, quyết định D-PLAT-1..6, luật R-PLAT-1..5: [docs/canon/KE-HOACH-GOI-CHUNG-BIZCITY-PLATFORM.md](docs/canon/KE-HOACH-GOI-CHUNG-BIZCITY-PLATFORM.md)
- **Canon chung: [docs/canon/](docs/canon/README.md)** — luật cấp hệ + tầm nhìn chung, điều phối xuyên suốt mọi repo (dời từ open-hub về đây 2026-12-05) <!-- [2026-12-05 03:14 PM Johnny Chu - Chu Hoàng Anh] CANON-HOME-2 -->
- Luật kỹ thuật gốc (R-*): [open-ketoan/docs/rules/](https://github.com/hoanganh8389/open-ketoan/tree/main/docs/rules)

**Bốn câu:** (1) không biết nghiệp vụ của app nào — app gắn vào qua cổng đăng ký; (2) chỉ nhận thứ ≥ 2 app cần; (3) mọi PR chạy test của mọi app đang dùng; (4) phá ⇒ major + ADR + hai bản song song.

## Kiểm

```bash
npm test     # mọi bộ kiểm tự kiểm: spine-check, standard-check, users-check, no-chuan, delivery, failure, loi, order-flow
node tools/standard-check.mjs --repo ../<repo>      # kiểm một repo khác cạnh bên
```

## Giấy phép

GPL-2.0-or-later ([LICENSE](LICENSE)). Nhãn hiệu BizCity: [TRADEMARK.md](TRADEMARK.md).

<!-- opensilk:footer:start -->
---

**More projects. More Silks. More experience to inherit.**

Campaign: [KILL SAAS NOW. 10 minutes. 90% done. If you want.](https://github.com/hoanganh8389/awesome-kill-saas) · Tools of the campaign: [Clone Everything](https://github.com/hoanganh8389/clone-everything) · [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) · [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) · [HTML to Anything](https://github.com/hoanganh8389/html-to-anything) · [AgentLess](https://github.com/hoanganh8389/agentless-skill).

**[Powered by Open Backend](https://github.com/hoanganh8389/open-backend).**

⭐ [Star Open Backend on GitHub](https://github.com/hoanganh8389/open-backend) · [Report an issue](https://github.com/hoanganh8389/bizcity-platform/issues) — Built in the open by the Open Backend maintainers.

**Càng nhiều dự án. Càng nhiều Silk. Càng nhiều kinh nghiệm để kế thừa.**

Chiến dịch: [Bỏ SaaS chỉ trong 10 phút, 90% đã xong, nếu bạn muốn.](https://github.com/hoanganh8389/awesome-kill-saas) · Công cụ của chiến dịch: [Clone Everything](https://github.com/hoanganh8389/clone-everything) · [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) · [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) · [HTML to Anything](https://github.com/hoanganh8389/html-to-anything) · [AgentLess](https://github.com/hoanganh8389/agentless-skill).

**[Powered by Open Backend](https://github.com/hoanganh8389/open-backend).**

⭐ [Star Open Backend trên GitHub](https://github.com/hoanganh8389/open-backend) · [Báo lỗi](https://github.com/hoanganh8389/bizcity-platform/issues) — Được xây dựng công khai bởi nhóm Open Backend.
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Contact · Liên hệ:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
