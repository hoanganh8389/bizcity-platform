# PHASE-007 · 10 — Kiểm kê chỉ số và mốc đầu

<!-- [2026-12-12 03:48 PM Johnny Chu - Chu Hoàng Anh] MAT-01 — kiểm kê: nối CA01–13 vào danh mục có sẵn, kiểm lại mốc đầu, đo tập PR -->

## 1. Chỉ số đề xuất nằm ở đâu trong danh mục có sẵn

Danh mục: [`opensilk-agent-adoption.json`](../../standard/metrics/opensilk-agent-adoption.json) (59 chỉ số). Mười trong mười ba chỉ số đã có chỗ; **ba chỉ số thật sự thiếu**.

| Đề xuất | Dùng lại | Còn thiếu gì |
|---|---|---|
| CA01 độ phủ tra cứu | — | **thiếu trong danh mục**; đo được bằng `pr-cohort` |
| CA02 người dùng đều | AP01 | mẫu số: người có PR đủ điều kiện trong 30 ngày |
| CA03 dùng lại đã xác minh | BR03, BR04 | cần quyết định trong CAPABILITY-MAP; import tĩnh chưa đủ |
| CA04 gắn PR và vai | — | **thiếu trong danh mục**; lịch sử 0 / 40, không điền ngược |
| CA05 ghi lại câu tra trượt | — | **thiếu trong danh mục**; biên nhận `NOT_FOUND` là nguồn |
| CA06 xử lý câu tra trượt | FW01, FW02 | — |
| CA07 bỏ mã trùng | PE08, sổ nợ LCQ | — |
| CA08 đóng góp tri thức | AD01, AD08, BR05 | "khi nào dùng" và ví dụ chưa được trích (ASSET-2) |
| CA09 độ phủ bằng chứng | TR09 | — |
| CA10 tác động của AI | PE01, PE03, PE04, PE05, ZF05 | chưa có lượt nào (MAT-02) |
| CA11 độ mới của số đo | BR06 | — |
| CA12 khép vòng | `learning_conversion`, `time_to_reuse_days` của CLL | mới có hai ca |
| CA13 chọn đúng ngay | AD07, AD10 | cần pilot |

Mười luật phát hiện D-01…D-10 không cần bộ kiểm mới: D-01, D-02 là `pr-cohort` và `verify-receipts`; D-03…D-06 là `capability-check`, LCQ và bộ câu đánh giá; D-07…D-10 là `library-activity` và `library-impact check`.

## 2. Kiểm lại mốc đầu của bản đề xuất

| Số trong bản đề xuất | Kiểm lại 2026-12-12 | Kết luận |
|---|---|---|
| 48 sự kiện, 40 dùng lại, 38 xác minh, 0 có PR, 0 có vai | đọc `library/_activity/*.jsonl` | khớp; 15 sự kiện chỉ dùng kiểu |
| 2.044 tệp, 41 cạnh, 38 phân giải (open-ketoan) | `library/_uses` | khớp |
| Hit@5 75 %, Hit@1 50 %, MRR 0,624 (24 câu độc lập) | `library/_agent/eval/report.json` | khớp |
| "Danh sách cổng không khớp tổng 5 / 12" | 12 cổng, 7 cổng đóng (chứng từ 1, UIF 1, kế toán 4, sao lưu 1) ⇒ 5 đạt; plugin tính lại độc lập cũng ra 5 | **không có lệch**, không cần sửa |
| 50 PR open-ketoan: 39 chủ, 11 ngoài chủ, 0 / 11 có bằng chứng tra | `pr-cohort` | khớp số PR; xem §3 vì tỷ lệ đó gộp cả PR tài liệu |
| Trust 95,4; 1.729 test đạt | ghi chú phát hành beta.21 | không chạy lại trong phase này |

**Ngưỡng khác nhau giữa bản đề xuất và danh mục** (Q-MAT-2):

| Chỉ số | Bản đề xuất | Danh mục (D30 / D90) |
|---|---|---|
| Hit@5 | ≥ 90 % trên bộ độc lập | AD06: 60 / 80 |
| Giảm token | ≥ 25 % | PE01: 20 / 50 |
| Giảm thời gian | ≥ 30 % | PE04: 20 / 50 |
| Giảm chi phí | ≥ 30 % | PE03: 15 / 40 |
| Tỷ lệ bài đạt | ≥ 80 % | PE05: 75 / 90 |

## 3. Mốc đầu: tra thư viện trước khi viết

Tối đa 50 PR đã merge gần nhất của mỗi repo, tính tới 2026-12-12 08:30 UTC. Dữ liệu: [`baseline/`](baseline/) (chỉ số PR, SHA, vai, loại; không có tên người).

```bash
node tools/pr-cohort.mjs fetch --repo hoanganh8389/open-ketoan --n 50 --until 2026-12-12T08:30:00Z --out <tệp>
node tools/pr-cohort.mjs report docs/phases/PHASE-007-ECOSYSTEM-MATURITY/baseline/*.json
```

| Repo | Nhóm | PR | Đủ điều kiện | Chưa rõ | Không áp dụng | Thiếu trường | Để trống | Không áp dụng (tự ghi) | Tự khai | Chạy lại được | Độ phủ tra cứu (CA01) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| open-ketoan | chủ | 39 | 3 | 9 | 27 | 3 | 0 | 0 | 0 | 0 | 0 / 3 |
| open-ketoan | người đóng góp | 11 | 5 | 2 | 4 | 1 | 4 | 0 | 0 | 0 | 0 / 5 |
| open-silk | chủ | 50 | 10 | 14 | 26 | 9 | 0 | 0 | 1 | 0 | 0 / 10 |
| open-cake | chủ | 35 | 8 | 8 | 19 | 8 | 0 | 0 | 0 | 0 | 0 / 8 |
| open-kiot | chủ | 23 | 8 | 5 | 10 | 8 | 0 | 0 | 0 | 0 | 0 / 8 |

**Đọc thế nào**

- **Độ phủ 0 là mốc xuất phát, không phải tỷ lệ vi phạm.** Trước 2026-12-12 chưa có biên nhận máy kiểm được, nên không PR nào có thể đạt.
- **Phần thiếu lớn nhất ở PR từ tài khoản chủ:** 28 trên 29 PR đủ điều kiện không có trường "Tra thư viện". Người đóng góp ở open-ketoan: 5 PR đủ điều kiện, bốn PR có trường nhưng để trống, một PR không có trường.
- Vậy sửa mẫu PR hay nhắc người đóng góp chưa đủ. Việc đầu tiên là các phiên làm việc của chính chủ dán biên nhận.
- Con số "0 / 11" của bản đề xuất có mẫu số gồm cả PR tài liệu. Mẫu số đúng là 5.

**Luật phân loại (Q-MAT-4):** *đủ điều kiện* = thêm tệp mã, hoặc thêm symbol xuất / action. *Chưa rõ* = sửa mã cũ, SQL, test, cấu hình; người phân loại, không tự miễn. *Không áp dụng* = chỉ tài liệu, tệp sinh, PR rỗng.

## 4. Biên nhận tra cứu

```bash
node tools/library-agent.mjs search "làm tròn tiền" --release 0.8.0-beta.21 --receipt
```

In một dòng để dán vào mục "Tra thư viện" của mẫu PR hoặc mảng `searched` của biên nhận CLL. Không cần khuôn hay sổ mới. `verify-receipts <tệp>` chạy lại từng dòng:

| Kết quả | Nghĩa |
|---|---|
| `REPLAYED` | câu tra này, trên bản này, ra đúng kết quả này |
| `DIFFERS` | kết quả bị sửa, hoặc đồng nghĩa đã đổi; người duyệt xem |
| `INDEX_STALE` | bản, chỉ mục hoặc luật tra đã đổi; không kết luận |

`NOT_FOUND` cũng là biên nhận hợp lệ và là thứ có giá trị nhất: nó chỉ ra chỗ thư viện cần bổ sung.
