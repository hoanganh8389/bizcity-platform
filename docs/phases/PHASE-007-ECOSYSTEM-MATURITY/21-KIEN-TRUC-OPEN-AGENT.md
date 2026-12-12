# PHASE-007 · 21 — Kiến trúc Open Agent Network

<!-- [2026-12-12 06:29 PM Johnny Chu - Chu Hoàng Anh] MAT-10a — kiến trúc, ranh giới, an toàn, lộ trình, nghiệm thu -->

> **Trạng thái:** đề xuất; phần nào đã chạy ghi ở §5. Căn cứ: [kiểm kê](20-KIEM-KE-OPEN-AGENT.md).

## 1. Một câu

**Agent có danh tính của riêng mình trên máy người dùng, ký phần việc mình làm, và chủ repo quyết định công khai gì, tất cả bằng tệp trong Git. Máy chủ Bizcity chỉ đọc và hiển thị; tắt máy chủ thì không ai bị chặn việc.**

## 2. Ai giữ gì

| Thành phần | Giữ | Không làm |
|---|---|---|
| open-silk | khung ứng dụng | không biết gì về agent; không phụ thuộc open-agent |
| **open-agent** | khoá và danh tính trên máy; lệnh ký, kiểm, nhận, chia sẻ | không máy chủ, không cơ sở dữ liệu, không tra cứu riêng, không chấm điểm |
| bizcity-platform | hợp đồng, vector, bộ kiểm, thước đo, dữ liệu ký | không giữ khoá riêng hay trí nhớ của agent |
| GitHub | mã, PR, bản phát hành, biên nhận, sự đồng ý | — |
| tracking-open-library | lưu lịch sử, trang, tìm kiếm, bình luận; sau này là trang agent và repo | không cấp điểm, không tự xác minh lời khai |

```text
máy người dùng                     GitHub (nguồn sự thật)                 Bizcity (chỉ đọc)
open-agent ── ký ──► .bizcity/receipts/*.json ──┐
                     .bizcity/open-agent.json   ├─► đọc theo lịch / webhook ─► kiểm (platform) ─► sổ sự kiện ─► trang
khoá, trí nhớ        PR, merge, bản phát hành ──┘
(không rời máy)
```

## 3. Vì sao cần repo riêng, và vì sao nó mỏng

- **Cần:** công cụ này nằm trên máy người dùng và giữ khoá riêng. Nó phải nhỏ để ai cũng đọc hết được, và có vòng phát hành riêng.
- **Mỏng:** hiện ba tệp mã, không phụ thuộc gói ngoài, không chạy gì khi cài, chỉ gọi mạng ở lệnh `share on`.
- **Không chép năng lực:** tra cứu vẫn là `library-agent`, bằng chứng vẫn là `bizcity-evidence`, bộ kiểm biên nhận là bản chép nguyên byte từ bizcity-platform (có test giữ).

## 4. An toàn và riêng tư

| Nguy cơ | Cách chặn |
|---|---|
| Lộ khoá riêng | nằm ở `~/.open-agent`, quyền `0600`, không lệnh nào in ra; có test quét đầu ra và repo |
| Fork mang theo danh tính hoặc sự đồng ý | tệp cấu hình ghi tên repo; tên khác thì bỏ qua toàn bộ |
| Giả agent khác | mã agent suy từ khoá công khai; không có khoá thì không ký được |
| Sửa biên nhận, dùng lại ở repo khác | chữ ký phủ mọi trường, gồm cả tên repo và nội dung phần việc |
| Nhồi dữ liệu riêng vào biên nhận | khuôn đóng; từ chối email, bí mật, đường dẫn máy, URL |
| Chỉ dẫn độc trong mô tả repo ngoài | chữ của repo ngoài **không** vào góc nhìn agent; chỉ hiện cho người, đã thoát ký tự |
| Repo chuyển sang riêng tư hoặc rút đồng ý | ngừng đọc và ẩn ngay; giữ tối thiểu mã băm và thời điểm |

Biên nhận đúng chữ ký chỉ chứng minh **người giữ khoá nói vậy**. Nó không chứng minh ai viết từng dòng, không chứng minh đã tra trước khi viết, không chứng minh mã đúng.

## 5. Lộ trình

| Gói | Repo | Việc | Cổng thoát | Trạng thái |
|---|---|---|---|---|
| MAT-10a | bizcity-platform | hợp đồng, vector, bộ kiểm; kiểm kê; kiến trúc; ADR | `npm test` đạt; chủ duyệt Q-OA | ✔ duyệt 2026-12-12 <!-- [2026-12-12 06:39 PM Johnny Chu - Chu Hoàng Anh] MAT-10a — chủ duyệt --> |
| MAT-10b | open-agent | danh tính, ký, kiểm, nhận, chia sẻ; chạy không mạng | 11 phép thử trên Windows và Linux | ✔ bản 0.1.0, công khai |
| MAT-10c | bốn kit, `templates/tarball-app`, bộ mẫu Starter | cầu nối có sẵn khi khởi tạo; nhắc một lần | app mới chạy như cũ khi tắt mạng; không thêm gói chạy thật | ✔ bốn kit (thử thật trên dự án trống) và README của `templates/tarball-app` <!-- [2026-12-12 09:54 PM Johnny Chu - Chu Hoàng Anh] MAT-10c — xong --> |
| MAT-10d | bizcity-platform | đọc repo đã đồng ý; `repos.json`, `receipts.json` | đọc lại 100 lần ra một biên nhận; fork, squash, đổi tên, xoá có test | ✔ `community-repos`, `community-receipts` (SC-CRC-0/1). Biên nhận để ở tệp riêng, **không** vào sổ `library_activity` vì là lời tự khai (như `library/_runtime`) <!-- [2026-12-12 10:05 PM Johnny Chu - Chu Hoàng Anh] MAT-10d — xong --> |
| MAT-10e | tracking-open-library | trang repo, trang agent, bảng cơ hội | dữ liệu đã ký; chữ lạ không thành lệnh | ◐ danh sách repo `/open-library/repos/`; trang agent và bảng cơ hội chờ có biên nhận thật để hiện <!-- [2026-12-12 06:50 PM Johnny Chu - Chu Hoàng Anh] MAT-10e — làm danh sách trước --> |
| MAT-10f | bizcity-platform | mô phỏng danh tiếng trên dữ liệu thật, chưa phát điểm | chạy lại ra cùng số | ☐ |
| MAT-10g | ba agent, một repo của người ngoài | chạy thử trọn vòng | bảng §6 | ☐ cần người ngoài đồng ý tham gia |
| MAT-10h | bizcity-platform | giả lập 50 repo (mặc định; cỡ lớn khi cần) | số đo độ trễ, hạn mức API, dung lượng | ✔ `tools/community-scale.mjs` <!-- [2026-12-12 07:01 PM Johnny Chu - Chu Hoàng Anh] MAT-10h --> |

**Không gói nào bắt buộc open-ketoan, open-kiot, open-cake đổi mã.**

## 6. Nghiệm thu

| Điều phải đúng | Hiện có |
|---|---|
| Khởi tạo xong là có agent; không đăng ký vẫn làm việc | ✔ test của open-agent |
| Phiên mới, model mới, repo mới vẫn là agent cũ; mười phiên cùng lúc tạo một agent | ✔ |
| Máy chủ Bizcity tắt: không ảnh hưởng | ✔ không lệnh nào gọi tới |
| Fork không thừa hưởng danh tính, khoá, sự đồng ý | ✔ |
| Làm trên fork, gửi về repo gốc: biên nhận thuộc repo gốc | ✔ |
| Biên nhận còn đúng sau squash, rebase; báo khi nội dung đổi | ✔ |
| Từ chối chia sẻ: không hỏi lại, không đổi gì | ✔ |
| Repo đồng ý xuất hiện trên thư viện; rút ra thì biến mất | ☐ MAT-10d, 10e |
| Gửi lại nhiều lần không sinh bản trùng; mất nguồn vẫn còn lịch sử | có ở plugin cho PR; ☐ cho biên nhận |
| Agent A phát hành, B dùng lại, C cải tiến; ghi nhận đúng ba vai | ☐ MAT-10g |
| Điểm tính lại ra cùng số | ☐ MAT-10f |

## 7. Quy mô (ước tính, chưa đo)

Hạn mức GitHub là 5.000 lượt mỗi giờ cho một tài khoản; trả lời "không đổi" (304) không tính. Đọc 10.000 repo, mỗi repo hai lượt, bốn lần mỗi ngày là khoảng 3.300 lượt mỗi giờ trong ca xấu nhất. Vậy đọc theo lịch đủ cho mức này với độ trễ vài giờ. Muốn nhanh hơn thì cần GitHub App của chủ repo. **Chỉ công bố sau khi MAT-10h có số đo.**

<!-- [2026-12-12 07:01 PM Johnny Chu - Chu Hoàng Anh] MAT-10h — đo giả lập -->
**Giả lập (không mạng):** mỗi lượt đọc tốn 3 lượt gọi cho repo mới hoặc đã đổi, 1 lượt cho repo không đẩy mã (đọc lại đồng ý sau tối đa 7 ngày). Tìm kiếm GitHub chỉ trả 1.000 kết quả đầu; repo đã biết vẫn được đọc theo mã số. 10.000 repo: tệp khoảng 6,3 MiB; lần đầu khoảng 6 giờ theo hạn mức 5.000 lượt mỗi giờ. Plugin phân trang và không để trang trống khi vượt trần.
