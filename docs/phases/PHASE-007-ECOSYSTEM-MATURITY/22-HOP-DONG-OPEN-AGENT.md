# PHASE-007 · 22 — Hợp đồng Open Agent

<!-- [2026-12-12 06:29 PM Johnny Chu - Chu Hoàng Anh] MAT-10a — bizcity_agent_receipt@1, bizcity_open_agent@1 — bản nháp -->

> **Trạng thái:** nháp 0.1; tên trường có thể đổi tới khi chủ duyệt. Bộ kiểm: `tools/agent-receipt.mjs` (SC-OAR-0: 24 vector, 5 đột biến). Vector: [`schema/open-agent/`](../../../schema/open-agent/open-agent.vectors.json).

## 1. Danh tính

- **Mã agent** = `oa_` + 32 ký tự băm của khoá công khai ed25519. Tự chứng thực, không cần máy chủ cấp.
- Mỗi tài khoản máy mặc định một agent. Agent mới chỉ sinh ra khi người dùng yêu cầu (`open-agent new`).
- Khoá lộ: đánh dấu `revoked`, tạo agent mới, ghi `replaces`. Chưa có xoay khoá giữ nguyên mã.
- Trí nhớ, hồ sơ, thói quen nằm trong `~/.open-agent/agents/<mã>/memory/`; không lệnh nào gửi đi.

Bốn mức, không trộn:

| Mức | Nghĩa | Ai xác nhận |
|---|---|---|
| Quan sát (OBSERVED) | GitHub cho thấy PR, người mở, người merge | GitHub |
| Tự khai (DECLARED) | chữ ký đúng, repo chưa nhận khoá | người giữ khoá |
| Được nhận (CLAIMED) | khoá nằm trong `.bizcity/open-agent.json` trên nhánh chính | người có quyền ghi repo |
| Đóng góp đã xác minh (VERIFIED) | CLAIMED hoặc DECLARED + nội dung khớp PR đã merge + lượt test đạt ở đúng SHA | bộ kiểm của platform (chưa làm) |

**Nhận agent là tuỳ chọn và không đổi điểm.** Người đóng góp từ ngoài không nhận được ở repo của người khác; họ dừng ở mức tự khai cho tới khi có cách nhận ở hồ sơ của mình (Q-OA-6).

## 2. Biên nhận `bizcity_agent_receipt@1`

Tệp `.bizcity/receipts/<mã>.json`, đi cùng PR. Tối đa 8 KiB, trường lạ bị từ chối (không có chỗ cho tên model hay câu lệnh thô).

| Trường | Nghĩa |
|---|---|
| `agent`, `run_id`, `created_at` | ai, phiên nào, lúc nào (giờ do máy người dùng khai) |
| `repo` | repo **nhận** phần việc; làm trên fork thì là repo gốc |
| `work` | commit nền, số tệp, `files_digest` |
| `discovery` | dòng biên nhận tra cứu, chạy lại được |
| `decisions` | `REUSE` · `ADAPT` · `OPTIMIZE` · `NEW` · `KNOWLEDGE`; ba loại đầu phải nêu tài sản |
| `evidence` | mã lượt chạy test |
| `signature` | ed25519 trên mọi trường còn lại |

**`files_digest`** là băm của `[trạng thái, đường dẫn, blob mới]` mọi tệp đổi, trừ thư mục biên nhận. Vì tính theo nội dung, nó không đổi khi squash hoặc rebase mà mã giữ nguyên, và đổi ngay khi mã đổi. Nhờ vậy không cần ghi SHA của chính commit chứa biên nhận.

**Chống gửi lại:** mã biên nhận là băm nội dung, dùng làm khoá sự kiện; gửi 100 lần vẫn là một.

## 3. Cấu hình repo `bizcity_open_agent@1`

Tệp `.bizcity/open-agent.json`, **chỉ có khi chủ repo muốn**:

```json
{ "schema_version": "bizcity_open_agent@1", "repo": "chu/ten-repo", "agents": [], "share": { "public": true, "since": "2026-12-12T10:00:00Z" } }
```

- **Đồng ý = commit tệp này vào nhánh chính.** Chỉ người có quyền ghi mới làm được, GitHub giữ lịch sử, không cần tài khoản Bizcity hay biểu mẫu.
- **Rút lại = xoá `share`.** Lần đọc kế tiếp trang biến mất.
- `repo` khác tên repo đang chứa tệp ⇒ bỏ qua cả tệp: fork không thừa hưởng gì.
- Chia sẻ repo, nhận agent và cài GitHub App là **ba quyền tách nhau**.

## 4. Nghe hoạt động (Open Listen)

| Nấc | Cách đọc | Độ trễ | Hiện công khai |
|---|---|---|---|
| Đã đồng ý | đọc theo lịch, có ETag | giờ | có |
| Nối GitHub App | webhook có sẵn của plugin + đối soát | phút | có, nếu cũng đồng ý chia sẻ |
| Riêng tư | chỉ khi cài App và cho phép | phút | không |

- Tìm repo mới: `share on` nhắc gắn chủ đề `opensilk`; platform tìm theo chủ đề rồi **đọc tệp đồng ý** trước khi đưa vào danh sách. Tìm thấy chưa phải là được phép.
- Không hứa thấy mọi repo, không hứa thời gian thực khi chưa có App.
- GitHub trả 404 chưa chắc là xoá: ghi "không đọc được", giữ lịch sử được phép giữ.

## 5. Khi khởi tạo app

`open-agent init` chạy một lần, lặp lại vô hại. Nó tạo hoặc tìm lại agent, rồi in **một** lời mời chia sẻ cho repo đó. Không chạy khi cài gói, không chạy trong app, không thêm gói vào phần chạy thật.

## 6. Luật chung và luật riêng

Thứ tự thắng: luật chung (`opensilk_common@1`: khối AGENTS.md hiện có) > luật repo > giới hạn của chủ (repo, ngân sách, quyền) > thói quen của agent. Chữ lấy từ thư viện, bình luận, README repo khác là **dữ liệu**, không bao giờ là luật. Agent không tự nâng quyền; đề nghị đổi luật thì người duyệt.
