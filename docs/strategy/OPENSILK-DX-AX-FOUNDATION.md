<!-- [2026-12-05 05:57 PM Johnny Chu - Chu Hoàng Anh] DXAX-HOME — chủ giao 2026-12-05: đưa đặc tả DX/AX Foundation (2026-12-03) lên bizcity-platform, nguyên văn + §14 trạng thái theo bằng chứng. -->
# OpenSilk — DX/AX Foundation

> **Bản chuẩn trên `main` của bizcity-platform** (R-FLOW-7: artifact, chat, nhánh chưa merge là bản làm việc). Thân tài liệu giữ **nguyên văn** bản chủ giao ngày 2026-12-03; mọi API, lệnh, đường dẫn, schema, ngưỡng trong đó là **đề xuất**, chưa phải mã đã có. Phần bổ sung của nền tảng nằm ở mục cuối (bản đồ sang cơ chế đang có, khoảng trống, việc từng repo).

**Đặc tả yêu cầu nghiệp vụ và triển khai cho Claude Code trong VS Code**  
**Ngày:** 2026-12-03  
**Trạng thái:** Đề xuất triển khai theo chỉ đạo chủ dự án; chưa phải canon/ADR đã duyệt, chưa phải báo cáo tính năng hoàn thành.  
**Repo chính:** https://github.com/hoanganh8389/open-silk  
**Ưu tiên:** Time to First Working App → Iterative Development → Extensibility → Distribution.

> **One request. One mockup. One working app. Then evolve.**
>
> Người dùng chỉ cần một yêu cầu hoặc một tài liệu. AI dựng mockup để người dùng duyệt. Sau khi duyệt, người dùng phải sớm nhìn thấy phần mềm thật chạy được, có thể nhập và lưu dữ liệu. Từ thành công nhỏ đó, tiếp tục hoàn thiện theo phản hồi thực tế.

---

## 0. Lệnh giao Claude Code

Đọc toàn bộ tài liệu này. Đóng vai Principal Framework Engineer, DX/AX Architect, Product Engineer và Verification Engineer. Làm việc trên repo OpenSilk hiện có trong VS Code, không khởi tạo framework mới.

1. Kiểm kê HEAD, phiên bản release, package exports, mã nguồn, test, các phase, lane và claims. Kiểm tra nhánh/worktree và thay đổi chưa commit trước khi sửa.
2. Đối chiếu các yêu cầu với implementation thật; tái sử dụng tối đa. Gắn từng đầu việc vào phase/checklist hiện hành; không tạo phase, registry, CLI hoặc runtime song song.
3. Ưu tiên một vertical slice P0 từ yêu cầu → mockup → duyệt → app thật → chỉnh sửa → verify. Hoàn thành slice này trước khi mở rộng framework theo chiều ngang.
4. Chạy app mẫu ngay trong môi trường phát triển VS Code, mở được bằng trình duyệt, cung cấp URL thật, thao tác thử, lưu lại bằng chứng kiểm thử và thời gian đo được.
5. Sau P0, hoàn thiện cơ chế template/plugin drop-in, vòng lặp sửa lỗi, tài liệu máy đọc, nâng cấp và triển khai theo thứ tự trong tài liệu. Marketplace là cuối cùng, không được chặn P0.
6. Không dừng ở nghiên cứu, README, skeleton, mockup tĩnh hoặc kế hoạch. Chỉ đánh dấu hoàn thành khi có implementation và evidence tương ứng. Không push main, phát hành hoặc thay đổi hạ tầng production ngoài thẩm quyền hiện hành.

Khi có blocker, ghi nguyên nhân, phạm vi ảnh hưởng và hướng xử lý. Tiếp tục các phần không bị chặn; không đánh dấu PASS cho bước bị skip.

## 1. Bối cảnh và mục tiêu sản phẩm

### 1.1. Nỗi đau

AI đã giúp việc sinh code trở nên dễ dàng nhưng người dùng chưa chắc biết database có đúng không, giao diện có dùng được không, khi mở rộng có phá phần mềm cũ không, dữ liệu có liên thông không, lỗi có truy vết được không. Người mới còn phải qua nhiều bước cấu hình, đọc tài liệu, cài phụ thuộc, tạo database và xử lý lỗi môi trường trước khi thấy thành quả.

Nếu mất quá nhiều thời gian trước lần chạy đầu tiên, người dùng rời đi dù framework có kiến trúc tốt. Nếu chỉ có mockup đẹp mà không có nghiệp vụ thực, người dùng không có niềm tin. Nếu AI mỗi lần sửa lại viết toàn bộ ứng dụng, phần mềm sẽ khó bảo trì.

### 1.2. Small Win First

**Thành công nhỏ đầu tiên phải là app chạy thật, không chỉ là code hoặc ảnh.**

- Đầu vào: một câu yêu cầu, một prompt, một tài liệu nghiệp vụ; có thể tiếp nhận đặc tả từ Clone Everything, Excel to Anything, Screenshot to Anything.
- Đầu ra đầu tiên: mockup trực quan có luồng thao tác, màn hình, dữ liệu mẫu và những giả định được nêu rõ.
- Sau một lần duyệt mockup: AI tự thực hiện các bước kỹ thuật trong phạm vi đã được phép, khởi động app thật và đưa URL để người dùng dùng thử.
- Sau lần chạy đầu: chỉnh từng yêu cầu nhỏ, thấy kết quả nhanh, giữ dữ liệu và nghiệp vụ cũ.
- Trước vận hành thật: kiểm chuẩn đầy đủ, xác nhận quy tắc nghiệp vụ còn thiếu, bảo mật, backup/restore, migration, readiness, UAT và release gate.

Không bắt người dùng học OpenSilk, hiểu migration hoặc hoàn thiện cả tài liệu dài trước khi có demo. Nhưng không vì tốc độ demo mà bỏ qua ràng buộc an toàn của core.

### 1.3. Hai lớp hoàn thành khác nhau

| Mức | Ý nghĩa | Điều kiện tối thiểu |
|---|---|---|
| MOCKUP | Preview để thống nhất giao diện và luồng sử dụng | Dữ liệu giả; đánh dấu rõ phần giả định, hành động mô phỏng; chưa có side effect thật |
| RUNNING DEMO | Small win: phần mềm thật chạy local/dev | Backend thật, DB PostgreSQL thật, API/action, dữ liệu lưu và đọc lại được, permission tối thiểu, smoke test |
| VERIFIED | Phạm vi nghiệp vụ được xác nhận và kiểm thử | Các acceptance test bắt buộc của scope pass, không còn critical unknown trong scope |
| PRODUCTION READY | Đủ điều kiện triển khai theo môi trường đích | Security, migration, backup/restore, compatibility, UAT, operational readiness, phê duyệt triển khai |

Không dùng từ production-ready cho demo. Nếu còn nghiệp vụ tài chính, thuế, phân quyền nhạy cảm hoặc quy tắc chưa xác nhận, phần đó phải disabled/quarantined hoặc mô phỏng được ghi rõ; không tự đoán rồi bật thực thi.

### 1.4. Phạm vi và nguyên tắc

Áp dụng cho ứng dụng quản trị doanh nghiệp, cá nhân, gia đình, freelancer và các ngành dọc phù hợp với OpenSilk. Không biến core thành engine game, editor multimedia hay framework mobile native. Giữ bảy giá trị Standard, Trust, Continuity, Usability, Scalability/Evolvability, Simplicity/Reusability và Sovereignty. DX/AX là cách thực thi các giá trị đó, không phải bộ thương hiệu thay thế.

## 2. User journey — yêu cầu đến app chạy

### 2.1. Happy path bắt buộc

```mermaid
flowchart LR
  A[One request or document] --> B[Scope and assumptions]
  B --> C[Interactive mockup]
  C --> D{User approves}
  D -->|Revise| C
  D -->|Approve| E[Reuse template and build]
  E --> F[Verify demo scope]
  F --> G[Running app URL]
  G --> H[User feedback]
  H --> I[Incremental changes and tests]
  I --> G
  G --> J[Separate production readiness gate]
```

| Bước | Hành động người dùng | AI/công cụ phải làm | Đầu ra |
|---|---|---|---|
| 1 | Gõ một yêu cầu hoặc đưa tài liệu | Phân tích mục tiêu, chọn scope nhỏ nhất hữu ích, tra capability và template | Scope, assumptions, record/workflow sơ bộ |
| 2 | Xem thử | Dựng preview bằng web-shell/ui-kit hoặc template có sẵn; dùng fixture tổng hợp | URL preview, các màn hình và luồng tương tác |
| 3 | Duyệt hoặc yêu cầu sửa mockup | Ghi nhận phiên bản mockup, scope, quyết định và các câu hỏi chưa chốt | Approval record của người dùng |
| 4 | Không cần lặp lại yêu cầu | Scaffold app, map entity/action/screen, cấu hình local dev, áp migration an toàn trên DB dev, seed demo | App code, DB, test, dev URL |
| 5 | Dùng thử app | Verify smoke flow, CRUD, permission, reload, persistence; đưa trạng thái rõ ràng | Running demo + build/verification report |
| 6 | Nêu yêu cầu tiếp theo | Impact analysis, thay đổi giới hạn, test bị ảnh hưởng, refresh | App cập nhật, không mất dữ liệu |
| 7 | Khi muốn dùng thật | Mở riêng quy trình verification và release | Go/no-go report |

Một lần duyệt mockup có thể bao gồm chấp thuận tạo/sửa code, cài dependency đã xác định và dùng database dev mới trong phạm vi hiển thị. Đây không phải sự đồng ý ngầm để xóa dữ liệu, sửa production, tải dữ liệu riêng tư lên dịch vụ ngoài, dùng bí mật, chạy code bên thứ ba không đáng tin hay bỏ qua chính sách quyền của môi trường Claude Code. Các thao tác rủi ro vẫn cần phê duyệt riêng.

### 2.2. Mockup contract

Mockup phải là preview có thể thao tác: danh sách, form, detail, điều hướng, validation mẫu, trạng thái empty/loading/error phù hợp; không chỉ là ảnh tĩnh. Ưu tiên render từ declarative screen/entity và UI components dùng chung để có thể chuyển từ preview adapter sang API thật, hạn chế sinh hai bộ frontend khác nhau.

Mockup không được ghi vào DB nghiệp vụ thật, gửi email, gọi thanh toán hoặc chạy external side effects. Dữ liệu tổng hợp, không chứa PII thật. Gắn nhãn DEMO/PREVIEW rõ ràng.

Mỗi màn hình phải có `screen key` ổn định và liên kết với entity/action/workflow dự kiến. Lưu preview version, spec revision/hash, scope, các màn đã duyệt, giả định và câu hỏi mở. Nếu yêu cầu thay đổi đáng kể scope đã duyệt, cho xem diff và yêu cầu duyệt lại phần thay đổi. Không tự tạo approval thay người dùng.

Mockup không chứng minh logic tính tiền, quyền, trạng thái, thuế, giá vốn hay kết nối thực tế. Những điều chưa biết phải được ghi thành giả định hoặc câu hỏi. Critical unknown chặn action liên quan, không nhất thiết chặn demo CRUD an toàn.

### 2.3. Ví dụ trải nghiệm P0

**Yêu cầu duy nhất:** “Tạo app quản lý tài sản cá nhân. Tôi muốn lưu tên tài sản, nhóm tài sản, ngày mua, giá mua, trạng thái; tìm kiếm và xem tổng giá mua.”

Mockup tối thiểu: dashboard tổng giá mua và số tài sản; danh sách có tìm kiếm/lọc; form thêm/sửa; chi tiết và lưu trữ tài sản. Dùng demo fixtures. Không tự thêm kế toán, khấu hao, giá trị thị trường hay nghiệp vụ thuế.

Sau khi người dùng duyệt, app thật phải:

- Có ít nhất một workspace dev và người dùng dev được tạo theo quy trình an toàn.
- Dùng OpenSilk entity/screen/action và PostgreSQL; số tiền theo cơ chế decimal/đơn vị tiền chính xác đã được xác minh trong phiên bản sử dụng, không dùng floating point tùy tiện.
- Thêm tài sản, sửa trạng thái, tìm kiếm và archive được; refresh trình duyệt/restart app vẫn còn dữ liệu.
- Tổng giá mua đúng trên fixture, có quy tắc rõ về tài sản archived và đơn vị tiền (ví dụ chỉ VND trong scope đã duyệt).
- Người không có quyền không thể truy cập hoặc sửa dữ liệu của workspace khác; không coi ẩn nút UI là phân quyền.
- Có test xác nhận các luồng trên và URL chạy thật.

**Yêu cầu tiếp theo:** “Thêm ngày hết hạn bảo hành và bộ lọc tài sản sắp hết bảo hành.” Claude chỉ thay đổi phần cần thiết, thực hiện migration additive có kiểm soát nếu cần, giữ tài sản đã nhập, kiểm tra test cũ và test mới. Nếu chưa có date/filter capability trong release đang cài, dùng đường mở rộng được hỗ trợ hoặc báo blocker; không ghi nhận capability chưa tồn tại.

## 3. Kiến trúc và ranh giới repo

Giữ stack hiện hành: TypeScript/Node, pnpm, PostgreSQL, Kysely + SQL migrations, Fastify, React web-shell theo ADR hiện hành. Không đổi sang Next.js chỉ để học DX, không dùng Prisma, không tạo một core thứ hai, không đưa nghiệp vụ ngành vào core.

| Repo | Vai trò |
|---|---|
| bizcity-platform | Chủ chuẩn liên repo, schema, conformance vectors; thay đổi chuẩn ở đây trước khi đồng bộ implementation |
| open-silk | Foundation runtime, SDK, CLI primitives, registry, diagnostics, dev tools, kiểm chuẩn, template nền |
| opensilk-agent-kit | Discovery, version pinning, hướng dẫn coding agents và bootstrap dùng core |
| clone-everything | Chuyển yêu cầu/tài liệu thành BusinessSpec, mockup/build orchestration, acceptance traceability |
| opensilk-skills | Skill catalog và phân phối skill |
| opensilk-benchmarks | Đo trải nghiệm, tài nguyên, token, độ đúng và tái lập |
| bizcity-open-setup | Provisioning và điều phối instance/rollout; không bắt buộc đối với app standalone |
| open-cake / open-ketoan / open-kiot / các app ngành | Nghiệp vụ, module thực tế, feedback về khả năng tái sử dụng |

Core First: kiểm capability hiện có trước khi viết mới. R-PLAT-3: năng lực đưa vào core nếu là hạ tầng chung theo canon hoặc có ít nhất hai app cần; nghiệp vụ đặc thù giữ ở app/kit. Tôn trọng public exports, không import nội bộ trái ranh giới. Không truy cập DB peer trực tiếp, không ghi ledger ngoài posting gate. BusinessSpec và quy tắc nghiệp vụ không được tái định nghĩa trong DX layer.

## 4. Chuẩn Developer Experience — CLI và VS Code

### 4.1. One-command start

Sử dụng CLI hiện có hoặc đã đặc tả (`bizcity` trong PHASE-005). `create-opensilk`/`opensilk` là tên public đề xuất, nếu sử dụng phải chỉ là entrypoint/alias cùng implementation; cần ADR nếu đổi convention. Không tạo hai CLI.

Các lệnh sau minh họa trải nghiệm đích, **không phải lệnh xác nhận đã tồn tại**:

```bash
# Một lần khởi tạo, dependency và DB dev được quản lý theo cấu hình an toàn
npx create-opensilk@latest my-app
cd my-app
pnpm dev

# Các command bên dưới cần map sang CLI đã duyệt
opensilk doctor --json
opensilk scaffold module assets
opensilk verify --json
```

| Năng lực command | Yêu cầu |
|---|---|
| create/init | Khởi tạo deterministic, version pin, chọn template, không ghi đè thư mục có dữ liệu |
| preview | Sinh/khởi động mockup với dữ liệu giả; nhận scope revision |
| dev | Khởi động web/API/DB dev cần thiết, in URL thật, kiểm tra port, hỗ trợ stop/restart |
| scaffold | Sinh module/entity/screen/test theo convention canonical |
| doctor | Kiểm tra Node, pnpm, PostgreSQL, dependency, env, schema, quyền, health, compatibility; remedy có thể thực hiện |
| capability discovery | Tìm API/capability và ví dụ đúng version, phân biệt released/main/partial/planned |
| test / verify | Smoke, affected tests, full regression/conformance theo profile |
| build / start | Build reproducible, chạy artifact production; không cần dev-only dependencies |
| module install/enable/disable/upgrade | Tuân theo module lifecycle contract; dry-run, dependency check, preserve data |
| info / inspect | Phiên bản thực, module state, diagnostics và trace theo quyền |
| deploy / upgrade | Preflight, manifest, rehearsal, backup, activate/recover; phối hợp Open Setup khi cần |

CLI hỗ trợ stdout JSON hợp lệ khi `--json`, exit code có tài liệu, không lẫn log màu vào JSON, non-interactive mode không tự chấp thuận thao tác phá hủy, thông báo lỗi tiếng Anh mặc định và i18n theo chuẩn. Không cần model/API key để khởi động app template đã có; AI generation là lớp riêng.

### 4.2. VS Code ready

- Repo/template có README Quick Start, `.env.example` không chứa secret, lockfile, lệnh `dev`, `test`, `build`, `verify` thống nhất.
- Cung cấp VS Code tasks/launch config mẫu nếu phù hợp toolchain: Start Dev, Run Tests, Doctor, Debug API. Không bắt buộc cài extension riêng.
- Claude Code trong VS Code có thể tìm AGENTS, capability registry, module manifest, BusinessSpec và test mà không đọc toàn bộ monorepo.
- Hỗ trợ terminal Windows và Linux/macOS trong phạm vi test công bố (tránh Bash-only mặc định); phát hiện Docker/DB/port thiếu và hướng dẫn rõ. Dùng DB dev riêng, không mặc định production credentials.
- App start tự kiểm tra schema; migration chỉ tự chạy trong môi trường dev mới/được phép, migration nguy hiểm luôn có review. Seed demo chỉ vào workspace dev/demo.
- Có health/readiness và clean shutdown; nếu một service lỗi, in đúng nguyên nhân thay vì báo app ready giả.

### 4.3. Convention over configuration

Đọc convention hiện có và chọn một cấu trúc tham chiếu duy nhất cho app mới: app manifest, business document/spec, modules, migrations theo source, API/web, tests, deploy config. Cấu trúc dưới đây minh họa, không ép migrate hàng loạt các repo cũ:

```text
my-app/
  README.md
  AGENTS.md
  business-doc.md
  .clone/                  # dùng artifact của Clone Everything, nếu có
  modules/assets/
    bizcity.module.json
    index.ts
    entities/
    actions/
    screens/
    migrations/
    tests/
  apps/api/
  apps/web/
  tests/acceptance/
  Dockerfile
  compose.yaml
  .env.example
  package.json
  pnpm-lock.yaml
```

Manifest và code phải tương ứng. Generated files có owner/provenance rõ; không ghi đè custom code khi scaffold lại. Không lưu secret, ảnh chụp thật, log chứa PII hoặc DB dump trong Git.

## 5. Chuẩn template và plugin drop-in — làm sớm, marketplace làm sau

### 5.1. Định nghĩa

| Thành phần | Vai trò | Khi nạp |
|---|---|---|
| Template | Điểm bắt đầu cho một app hoặc module, có code/spec/test/demo fixtures | Scaffold time; copy có provenance và version |
| Module/plugin | Gói capability mở rộng app qua SDK và manifest | Build/install có kiểm tra, enable theo lifecycle/tenant |
| Skill | Hướng dẫn AI sử dụng công cụ và nghiệp vụ | Agent discovery/invocation; không phải runtime plugin |
| Marketplace | Tìm kiếm, xếp hạng, phân phối template/plugin/skill | Sau khi local drop-in và verification ổn định |

**Drop-in là trải nghiệm của developer, không phải quyền cho code lạ thực thi tùy ý.** Mục tiêu: đặt template hoặc module tương thích vào đúng thư mục/nguồn khai báo, một lệnh discovery/doctor, một lệnh dev/build/install theo lifecycle, app chạy được. Không tự động chạy JavaScript tùy ý từ folder download hoặc hot-load code remote vào process production.

Đặc tả Module Lifecycle hiện có ghi module được khai trong mã đã build, không nạp từ ngoài tùy ý (tham chiếu ADR-0011 D3 trong tài liệu phase). Giữ ranh giới này. Nếu cần dynamic loading thực sự, phải có ADR riêng, threat model, integrity checks, isolation và phê duyệt; không nằm trong P0/P1.

### 5.2. Template contract tối thiểu

Tái sử dụng schema/manifest hiện có nếu đáp ứng; chỉ mở rộng canonical contract sau review. Các thuộc tính ngữ nghĩa cần có:

- ID ổn định, tên, loại (`app`, `module`, `screen` hoặc loại được chuẩn duyệt), version, owner, provenance, license.
- Core/package/module compatibility range; bản đã test chính xác và digest/commit khi cần.
- Danh sách capability/dependency, file entries, input parameters, schema version.
- Business document/spec (nếu có nghiệp vụ), acceptance test, synthetic seed, instructions và deployment profile.
- Install/validation plan; generated files vs custom files; policy xung đột tên/file và nâng cấp.
- Không yêu cầu network/runtime key ngoài scope; không chạy postinstall tùy ý hoặc script chưa review từ nguồn không tin cậy.

MVP local registry: đọc thư mục template đã được cấu hình hoặc manifest index checked-in; validate schema, check dependency/version, preview file plan; scaffold vào thư mục sạch. Không cần database marketplace, rating, payment, account service hoặc registry remote mới.

Ví dụ UX mục tiêu (tên lệnh/đường dẫn cần map theo canon):

```text
$ opensilk templates list --local
minimal-app      verified for core X.Y.Z
personal-assets  verified for core X.Y.Z

$ opensilk create my-assets --template ./templates/personal-assets
✓ manifest valid
✓ compatible core and dependencies
✓ generated app and tests
✓ ready for dev
```

### 5.3. Plugin/module contract tối thiểu

Reuse `bizcity_module@1`, `defineModule`, `module_registry`, `tenant_modules`, migration sources, existing action/screen/permission/event registries. Không tạo `plugins` database/registry thứ hai để thay module system. Có thể dùng tên plugin cho UX/distribution; runtime identity là module canonical.

Module phải khai key namespaced, version, required core/capabilities, dependency graph, entity/action/screen/workflow/settings/permissions và hooks/lifecycle bằng public APIs được release hỗ trợ. Khi có migration/seed/subscriber/job, khai rõ. Ownership dữ liệu theo domain; disable không xóa dữ liệu. Uninstall/purge là bước riêng có export/backup và xác nhận.

Discovery chỉ đọc manifest và không thực thi source chưa tin cậy. Kiểm schema, path traversal/symlink escape, key collision, version mismatch, vòng dependency, license/provenance, hash/integrity và permission changes. Build/test module với dependencies đã pin; migration plan riêng. Sau install mới enable theo tenant/workspace và cập nhật menu/screen/API/MCP phù hợp; server phải enforce permission và module gate.

Ví dụ UX mục tiêu:

```text
$ opensilk module discover ./modules/warranty
✓ manifest found (personal.warranty)
✓ dependency personal.assets satisfied
✓ no key collisions
✓ permission and migration plan available

$ opensilk module install personal.warranty --dry-run
# review plan, then apply in approved dev environment
$ opensilk module install personal.warranty
$ opensilk module enable personal.warranty --tenant demo
$ opensilk dev
```

Nếu current implementation chỉ hỗ trợ module compile-time, implement local drop-in bằng generation của registry/import entry rõ ràng + rebuild/restart; không phá vỡ ADR để đạt chữ “drop-in”. Không để code development loader lọt vào production.

### 5.4. Proof bắt buộc trước marketplace

1. Copy template `minimal-app` vào local registry, discovery → scaffold → dev → smoke test trên môi trường sạch.
2. Copy module mẫu `personal.warranty` vào app personal-assets; doctor phát hiện, dry-run báo thay đổi, install/enable; màn hình và API mới hoạt động.
3. Disable module: route/action/MCP bị chặn đúng chuẩn, dữ liệu cũ còn; enable lại hoạt động. Duplicate install/restart không tạo job, subscriber hay dữ liệu trùng.
4. Module sai version/thiếu dependency/key collision/manifest lỗi bị từ chối có hướng dẫn; app cũ vẫn hoạt động. Không exec script trong bước discovery.
5. Upgrade module có migration additive và regression test; verify dữ liệu đã tồn tại không mất.
6. Cùng module framework được chứng minh trên app mẫu thứ hai hoặc chứng minh là hạ tầng chung theo canon; không đưa riêng logic bảo hành vào core.

## 6. Error Handling và Dev Inspector

Reuse `bizcity_errors@1`, `AppError`, `Errors.*`, ERROR_CATALOG, requestId/traceId, Inspector PHASE-006, error classification hiện có. Không lập error catalog thứ hai, không sửa wire contract khi chưa qua bizcity-platform.

Một lỗi phải có thông tin phù hợp với bốn nhóm: end user (sai ở đâu/làm gì), developer (module/action/trace), AI (code/reason/remedy/retry policy có cấu trúc), operator (tần suất, phạm vi, health). Chỉ hiển thị thông tin được phép; log và diagnostic pack redaction theo allowlist. Dev overlay chỉ bật ở development, không trả raw stack, SQL params, secrets, PII ra client production.

Chuẩn hóa API/MCP/UI/CLI/job/migration/module lifecycle/sync error. Business rejection khác system failure. Retry theo catalog, giới hạn/backoff, ghi lại Idempotency-Key theo hợp đồng; với giao dịch không xác định kết quả phải kiểm trạng thái trước khi thử lại. Không tự thêm retry cho ghi tiền.

Safe AI recovery: không bỏ guard/RLS, unique constraint, validation, khóa kỳ, acceptance tests; không sửa expected value chỉ để pass; không ghi thẳng DB peer/ledger; không reset DB khi gặp migration lỗi; không che lỗi bằng fake data. AI phải báo nguyên nhân và remedy, giữ test hồi quy cho lỗi đã gặp. Inspector hỗ trợ copy diagnostic pack đã che thông tin.

## 7. Fast Refresh và vòng lặp phát triển

| Loại thay đổi | Hướng xử lý |
|---|---|
| CSS/React | HMR bằng công cụ frontend phù hợp đã có hoặc được duyệt; không viết bundler |
| Screen metadata | Revalidate cache/metadata theo revision; giữ form đang nhập nếu an toàn |
| Entity không đổi schema | Reload/restart có kiểm tra registry |
| Action/workflow/permissions | Ưu tiên backend graceful restart, invalidate authz/cache phù hợp; không giữ quyền đã thu hồi |
| Migration | Preview plan, dùng DB dev riêng, approval theo rủi ro; không auto destructive |
| Core/contract | Build, conformance và compatibility; full verification trước phát hành |

BusinessSpec revision/traceability do Clone Everything điều phối; OpenSilk cung cấp primitives, dependency info, runtime reload và test. Không sinh lại codebase mỗi lần người dùng đổi một trường. Ghi change set, preserve IDs và data, incremental migration/test. Affected test runner phải fallback full suite khi không phân tích được dependency; full mandatory regression trước release.

Acceptance: restart không duplicate cron/subscriber/outbox; drain hoặc xử lý đúng request đang thực hiện; không reuse stale permission; không mất committed data. Nếu HMR phức tạp, P0 dùng restart an toàn trước, không chặn small win để xây HMR tổng quát.

## 8. Documentation Foundation — Human + AI

Giữ docs phase/ADR hiện hữu. Tạo lối vào cho người dùng mới: Quick Start, First App (request → preview → app), First Module (drop-in), tutorials, guides, API/CLI reference, troubleshooting, deploy/upgrade. Public docs English-first theo AGENTS hiện tại; tiếng Việt ở bản tương ứng. Tài liệu nội bộ đang có giữ nguyên.

Machine-readable artifacts: capability registry, public API/index, error catalog, template/module manifests, compatibility/release evidence. **Không tạo nguồn sự thật trùng**: generate từ public exports, canonical standards và registry hiện có; map tên file đề xuất vào implementation hiện tại. Mỗi capability nêu status released/main/partial/planned/blocked, version, source, evidence, limitations. Agent không dùng API chưa release trừ khi đã chọn dev-link có chủ đích.

CLI discovery có thể phục vụ AI trước; MCP documentation/discovery là cải tiến sau khi data source và CLI ổn định. `llms.txt` nếu dùng là index tài liệu, không thay AGENTS hoặc canon. Test compile/chạy code examples, link check, manifest/version drift. Docs release phải khớp artifact release; không dựa vào README trên main để tuyên bố API đã phát hành.

## 9. Verification, deployment và compatibility

P0: app dev thật và smoke/acceptance tối thiểu, PostgreSQL thật; test bị skip không tính PASS. P1+: reusable test harness theo `@bizcity/testing` hoặc package/test helpers thực tế đã duyệt. Kiểm negative permission, tenant isolation, idempotency, persistence, upgrade, contract/schema.

Deployment: local dev và standalone Docker Compose là profile ưu tiên; personal/family dùng cấu hình đơn giản nhưng giữ PostgreSQL. Connected/Enterprise profiles sau, phối hợp Open Setup. Build artifact deterministic/pinned, health/readiness, env validation, module/core/schema version, SBOM/provenance nếu tooling hỗ trợ, backup/export/restore, graceful shutdown. App chạy độc lập không buộc có Open Setup hoặc vendor cloud.

Upgrade: preflight → backup và restore rehearsal → migration rehearsal trên bản sao → deploy artifact → verify dữ liệu/nghiệp vụ → activate hoặc recover. Rollback binary không đồng nghĩa rollback schema/data. Migration irreversible cần forward-fix hoặc phương án restore và reconciliation được phê duyệt; không ghi đè transaction mới. Tái sử dụng `tools/dien-tap/`, `tools/ma-tran-app.mjs`, hiện thực version/compatibility checks. Test tương thích open-cake/open-ketoan theo lane, không tự sửa repo app khác ngoài thẩm quyền.

Observability: health/readiness, OpenTelemetry/Inspector, trace request/action/module, slow query và sync diagnosis theo implementation thật. Phân biệt log dev và log production; không tạo một telemetry backend bắt buộc.

## 10. Backlog ưu tiên — delivery order

Đây là nhóm công việc (priority buckets), không phải mã phase mới. Claude phải map vào checklist/claims hiện hành và xác nhận owner. Nếu một đầu việc đã có thì reuse/test, không làm lại.

| Priority | Deliverable | Exit gate |
|---|---|---|
| P0-A | Audit & baseline tối thiểu; chọn release/core dev mode, xác minh CLI/server/module SDK/UI/test primitives | Bảng capability/version/evidence; chọn slice có thể chạy; blocker rõ |
| P0-B | One request → interactive mockup → approval → running demo trong VS Code | App personal-assets chạy, lưu thật, smoke test, URL thật, không fake approval |
| P0-C | Feedback loop một thay đổi nhỏ | Thêm bảo hành/filter, dữ liệu cũ còn, test cũ và mới pass; đo thời gian |
| P1-A | Local template drop-in và module/plugin drop-in | Proof §5.4, compatibility/permission/migration/disable tests |
| P1-B | DX cơ bản: doctor, actionable errors, safe restart, dev tasks, docs first app/module | Người khác chạy từ repo sạch theo README, không sửa tay framework |
| P2 | Foundation chuẩn hóa đầy đủ: capability discovery, generated docs, dev overlay, affected tests, reference templates khác | Evidence, test suite và benchmark tái lập |
| P3 | Deploy/upgrade/recovery, compatibility và release readiness | Backup/restore drill, app matrix, release report |
| P4 | Marketplace/distribution nâng cao | Sau khi manifest/drop-in/verification ổn định; catalog remote, discovery, moderation nếu cần |

P0 không bị chặn bởi marketplace, plugin remote, full HMR, multi-app sync E2E tổng quát, website docs hoàn chỉnh, enterprise orchestration hoặc cả bộ capability chưa liên quan. Tuy nhiên P0 không được bypass bảo mật và tính toàn vẹn trong scope demo.

Map tham chiếu đã thấy trong repo: S004-W3-1/server, S005-ML-2…4 (lifecycle/CLI/testing), S005-F (entity/view), S005-BX (Core First/doctor), S005-UC (compatibility), PHASE-006 (Inspector), Roadmap M3/M7. Lane R release/server/CLI/testing; lane T framework/registry/UI; Inspector theo lane được giao trong LANES mới nhất. Không tự cấp số ADR/luật hoặc sửa shared files trước claim.

## 11. Acceptance test matrix và benchmark

Các mã DX-AT dưới đây là ID nghiệm thu **đề xuất**, không phải canon đã cấp. Gắn vào test thật và checklist hiện hành. Phạm vi P0/P1 phải có test tự động nơi khả thi và manual observation có evidence cho bước trải nghiệm.

| ID | Given / When / Then | Gate |
|---|---|---|
| DX-AT-01 | Repo sạch và prerequisites đã có / nhập một yêu cầu / tạo mockup tương tác và scope assumptions, không ghi DB thật | P0 |
| DX-AT-02 | Mockup chưa duyệt / yêu cầu build theo luồng / không ghi nhận approval giả; khi người dùng duyệt / tiếp tục đúng scope | P0 |
| DX-AT-03 | Mockup được duyệt / bootstrap app / URL thật trả ready và UI/API dùng được | P0 |
| DX-AT-04 | App demo / thêm tài sản, reload và restart / record còn đúng, tổng fixture chính xác | P0 |
| DX-AT-05 | Người dùng không có quyền hoặc workspace khác / gọi API trực tiếp / bị từ chối, không lộ dữ liệu | P0 |
| DX-AT-06 | Có unknown nghiệp vụ nhạy cảm / thử action chưa được xác nhận / action bị khóa hoặc được đánh dấu mô phỏng, không side effect thật | P0 |
| DX-AT-07 | Đã có dữ liệu / yêu cầu thêm bảo hành / chỉ thay đổi phạm vi liên quan, dữ liệu và test cũ còn đúng, test mới pass | P0 |
| DX-AT-08 | Thiếu DB/env/port hoặc version sai / chạy doctor / có nguyên nhân + remedy, exit code đúng, JSON parse được | P1 |
| DX-AT-09 | Template local hợp lệ / scaffold app mới / build/test/dev từ repo sạch, không sửa thủ công core | P1 |
| DX-AT-10 | Module local hợp lệ / discover, install, enable / module chạy, menu/API/MCP theo quyền | P1 |
| DX-AT-11 | Manifest lỗi, dependency cycle, key collision, version mismatch hoặc path escape / discover/install / bị chặn, app cũ còn chạy, không exec code lạ | P1 |
| DX-AT-12 | Module có data / disable rồi enable / dữ liệu giữ, endpoint chặn khi disable, enable lại dùng được | P1 |
| DX-AT-13 | Install/restart lặp / chạy lại / không trùng migration, scheduler, subscriber, seed và giao dịch | P1 |
| DX-AT-14 | Lỗi validation, conflict, permission, internal / qua API/UI/CLI / code, requestId/trace nếu bật, remedy, không lộ secrets | P1–P2 |
| DX-AT-15 | Thay đổi frontend/backend / refresh / giữ dữ liệu committed, không trùng side effects, test chọn lọc hoặc fallback đúng | P2 |
| DX-AT-16 | Docs/capability nói API released / chạy check / export và example đúng artifact version | P2 |
| DX-AT-17 | Backup fixture / restore môi trường mới / đối soát records, quyền và nghiệp vụ đúng | P3 |
| DX-AT-18 | Nâng core/module có migration / rehearsal + compatibility / không lỗi mới bắt buộc, không mất dữ liệu; blocker báo đúng | P3 |
| DX-AT-19 | Agent gặp lỗi / cố sửa bằng bypass guard hoặc expected test / negative check/review phát hiện, không coi là pass | P0–P3 |
| DX-AT-20 | Dev-only loader/overlay / build production / không expose debug information hoặc cho nạp module tùy ý | P2–P3 |

### SLO mục tiêu đề xuất (chưa đo)

| Metric | Mục tiêu ban đầu |
|---|---|
| Time to First Mockup | ≤ 2 phút với app nhỏ, model và dependencies sẵn |
| Approval to First Working App | ≤ 5 phút với template nhỏ và môi trường warm |
| Time to First Working App | ≤ 10 phút tổng thời gian xử lý kỹ thuật; báo riêng thời gian chờ người duyệt |
| Time to First Module | ≤ 2 phút sau khi template/module local có sẵn |
| Incremental change | ≤ 3 phút với thay đổi nhỏ đã có capability |
| UI HMR / backend restart | P95 ≤ 1s / ≤ 5s trên benchmark đại diện sau P0 |
| Quality | 100% test bắt buộc trong scope pass; 0 skipped mandatory test |

Đo cold/warm riêng, báo chi phí tải dependency/image, model/token, cấu hình máy, OS, core/kit/commit, số lần chạy, dataset, median và P95 khi đủ mẫu. Không làm đẹp số bằng cách loại bỏ bước lỗi; nếu chưa đạt thì ghi số thật và bottleneck. So sánh AI build từ đầu vs reuse với cùng scope, model và quality gate. Không lấy 90% foundation reuse hoặc 10 phút làm kết quả đã chứng minh.

## 12. Deliverables, evidence và definition of done

Các tên file sau là gợi ý, map vào convention và scoreboard đang tồn tại thay vì tạo bản sao:

- Foundation DX/AX section hoặc tài liệu dẫn từ `docs/FOUNDATION.md`.
- Research/gap matrix: capability, owner, version, implementation, tests, status, limitations.
- Phase/checklist mapping, claims, ADR nếu cần, CHANGELOG theo R-PLAT.
- Working P0 app, mockup artifacts, business-doc/spec/acceptance traceability, local URL, screenshot/recording fixture và lệnh chạy.
- Template/module examples và proof drop-in; test negative; clean install report.
- Quick start, troubleshooting, generated capability/error references, VS Code tasks nếu phù hợp.
- DX/AX metrics bổ sung vào scoreboard hiện có hoặc extension đã duyệt, không ghi đè điểm ERP-12/DX cũ. Rubric 0 chưa có / 1 đặc tả / 2 partial / 3 chạy + test / 4 app thực tế dùng / 5 release + benchmark + kiểm chứng.
- Release-readiness report: commit, version, actual test commands, passed/failed/skipped/blocked, compatibility, known limitations, next work. Chỉ report released khi đã xác minh artifact.

**P0 DONE** chỉ khi người dùng có thể trải nghiệm URL app thật sau duyệt, lưu dữ liệu thật trên PostgreSQL dev, thực hiện ít nhất một vòng feedback không mất data, smoke/acceptance trong scope pass và có evidence tái lập. **P1 DONE** chỉ khi local template/module drop-in được chứng minh không cần marketplace. Nếu blocker ngoài quyền hạn làm P0 không hoàn thành, ghi BLOCKED/PARTIAL và demo phần thực hiện được, không báo DONE.

## 13. Nguồn tham chiếu bắt buộc khi bắt đầu

Các nguồn dưới đây đã được khảo sát trong trao đổi trước hoặc là tài liệu repo liên quan. Claude phải mở lại HEAD/release đang sử dụng và kiểm tra implementation/test, vì tài liệu có thể lệch thời điểm.

- [OpenSilk README](https://github.com/hoanganh8389/open-silk/blob/main/README.md), [Foundation](https://github.com/hoanganh8389/open-silk/blob/main/docs/FOUNDATION.md), [Architecture](https://github.com/hoanganh8389/open-silk/blob/main/docs/ARCHITECTURE.md).
- [AGENTS](https://github.com/hoanganh8389/open-silk/blob/main/AGENTS.md), [LANES](https://github.com/hoanganh8389/open-silk/blob/main/docs/phases/LANES.md), [CLAIMS](https://github.com/hoanganh8389/open-silk/blob/main/docs/phases/CLAIMS.md).
- [Progress](https://github.com/hoanganh8389/open-silk/blob/main/docs/PROGRESS.md), [Roadmap](https://github.com/hoanganh8389/open-silk/blob/main/docs/ROADMAP.md), [DX Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/scoreboard/DX.md), [ERP Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/scoreboard/SCOREBOARD.md).
- [Module Lifecycle specification](https://github.com/hoanganh8389/open-silk/blob/main/docs/phases/PHASE-005-KHUNG-UNG-DUNG-KHAI-BAO/50-MODULE-LIFECYCLE.md), [core errors](https://github.com/hoanganh8389/open-silk/blob/main/packages/platform/src/core/errors.ts), [compatibility matrix tool](https://github.com/hoanganh8389/open-silk/blob/main/tools/ma-tran-app.mjs).
- [Canonical errors](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-ERRORS-v1.md), [bizcity-platform](https://github.com/hoanganh8389/bizcity-platform), [Open Setup](https://github.com/hoanganh8389/bizcity-open-setup).
- [Clone Everything](https://github.com/hoanganh8389/clone-everything), [Agent Kit](https://github.com/hoanganh8389/opensilk-agent-kit), [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything), [Skills](https://github.com/hoanganh8389/opensilk-skills), [Benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).
- [Next.js documentation](https://nextjs.org/docs) — tham khảo về CLI, project conventions, fast refresh, errors, docs, templates và self-hosting; không phải yêu cầu thay stack.

Snapshot quan sát trước: README ghi release 0.7.4; có khối framework mới trên main chưa release; Agent Kit từng pin 0.7.0; Progress ghi CI GitHub bị chặn do thanh toán ở thời điểm báo cáo. Đây là các điểm cần xác minh lại, không coi là hiện trạng vĩnh viễn. Các command, tên artifact, SLO, app mẫu và ID test trong tài liệu là đề xuất triển khai; không khẳng định đã tồn tại hoặc đã đạt. Tài liệu không yêu cầu marketplace ngay, không yêu cầu tách repo DX mới, không yêu cầu dynamic runtime plugin loader.

---

**North Star:** Người mới thấy app chạy thật càng sớm càng tốt; người dùng có thể sửa dần mà không đánh đổi Trust; developer có thể đưa template/module vào app theo một chuẩn duy nhất; AI biết cách sử dụng nền tảng mà không phải phát minh lại nó.

**One request. One mockup. One working app. Infinite iterations.**


---

## 14. Trạng thái triển khai tại 2026-12-05 (bổ sung của bizcity-platform)

<!-- [2026-12-05 05:57 PM Johnny Chu - Chu Hoàng Anh] DXAX-HOME — đặc tả DX/AX Foundation (chủ giao 2026-12-03) đưa về bizcity-platform làm bản chuẩn; trạng thái theo bằng chứng đã merge ở open-silk. -->

§0–§13 ở trên là **nguyên văn** đặc tả chủ giao ngày 2026-12-03. Trước hôm nay đặc tả chỉ nằm trong phiên làm việc, chưa commit vào repo nào; open-silk chỉ dẫn chiếu ("đặc tả DX/AX §…"). Từ nay bản chuẩn ở đây, cùng chiến lược [Agent-Centric](BIZCITY-AGENT-CENTRIC-STRATEGY.md) và canon [Lean Dual Trust](../canon/LEAN-DUAL-TRUST-CANON.md). Mã DX-AT-01…20 vẫn là ID nghiệm thu **đề xuất**, như §11 đã ghi.

| Nhóm §10 | Trạng thái | Bằng chứng (open-silk, trừ khi ghi khác) |
|---|---|---|
| P0-A audit & baseline | xong phần kiểm kê | `docs/trust/TE-0-KIEM-KE.md`; claims DX-P0 |
| P0-B một yêu cầu → mockup → duyệt → app chạy | xong trên app tham chiếu | `examples/personal-assets/` (mockup 8140, app 8141, `approval.json` có `specHash`), `EVIDENCE.md` |
| P0-C một vòng sửa | xong trên app tham chiếu | module drop-in "Bảo hiểm" (`modules/insurance/`) |
| P1-A template drop-in + module drop-in | xong | `bizcity_template@1` (repo này, #60), `tools/opensilk-template.mjs` (#303), khung module trên app thứ hai (#304), `@bizcity/module-sdk/dev-loader` |
| P1-B DX cơ bản | xong phần doctor / lỗi có cách sửa / khởi động lại / hướng dẫn | claims DX-P1B; `docs/guides/FIRST-APP.md`, `FIRST-MODULE.md`, `FIRST-TEMPLATE.md` |
| §11 SLO đo thật | đo một hồ sơ | `tools/do-slo-dx.mjs` (#324). Windows, 10 ấm + 10 lạnh, 20/20 thành công, trung vị 62,8 s / 74,3 s: opensilk-growth #12 `reports/evidence/slo-windows-dev-2026-12-05.md`. Chưa có linux-ref, chưa có p95 |
| P2 capability discovery, generated docs (DX-AT-16), dev overlay | chưa làm | — |
| P3 deploy / upgrade / recovery | chưa làm | backup drill (TE0-5) vướng cổng `pg_dump` |
| P4 marketplace | để sau, đúng §10 | — |

**Rủi ro đang mở:** `node.exe` sập native trên Windows (open-silk `docs/LOI-DA-GAP.md` L-160, chưa rõ nguyên nhân). Công cụ đo ghi lần sập là `invalid` kèm lý do, không tính là thành công.

**Liên hệ chỉ số:** SLO §11 ↔ ZF02 / ZF03 / ZF04 / ZF05 của [bảng chỉ số áp dụng](../standard/BIZCITY-ADOPTION-SCOREBOARD-v1.md); Time to First Working App ↔ LDT-K05 (xem [bản đồ chỉ số Lean Dual Trust](../standard/metrics/LEAN-DUAL-TRUST-SCOREBOARD-MAP.md)).
