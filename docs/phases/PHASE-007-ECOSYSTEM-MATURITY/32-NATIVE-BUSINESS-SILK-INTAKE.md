# 32 · MAT-12 — Tiếp nhận nghiệp vụ thành Silk trước khi code

<!-- [2026-12-14 08:20 PM Johnny Chu - Chu Hoàng Anh] MAT-12 — hiện trạng, thiết kế, đo và điều kiện mở rộng -->

> **Chuẩn:** [`bizcity_silk_thread@1`](../../standard/BIZCITY-SILK-THREAD-v1.md) §5c, §6 · **Canon:** [bốn mặc định](../../canon/SILK-THREAD-CANON.md) · **Skill:** [`business-silk-intake`](../../../skills/business-silk-intake/SKILL.md)
> **Trạng thái:** ◐ thí điểm ở open-ketoan, mức nhắc. Chưa đổi khối chung, Starter hay repo khác.

Contributor phát triển phần mềm như bình thường. Agent giữ lại tri thức nghiệp vụ, ngay từ lúc nhận yêu cầu.

## 1. Hiện trạng và khoảng trống

| Đã có | Thiếu | Lấp bằng |
|---|---|---|
| Luật mục 6 của khối chung: tra trước khi lập kế hoạch, tạo sợi **sau khi làm** | Sợi không có ở lúc nhận yêu cầu; phiên dừng ở câu hỏi thì mất hết tri thức | mục "Nhận yêu cầu nghiệp vụ" trong `AGENTS.md`, skill |
| `find`, `show`, `stale`, `impact`, `check`, `index` | Cách biết một PR nghiệp vụ đã có quyết định Silk chưa | lệnh `gate` |
| Dòng `Silk:` trong mô tả PR | Không nằm trong Git, không đo lại được | quyết định suy từ diff; REUSE / NO-OP ghi ở commit |
| `kpi`, `capture` | Chỉ đo vùng đã có sợi | `intake`, `quality` |
| Hook trước khi đẩy của open-ketoan | Chưa nhắc Silk | một dòng nhắc, không chặn |

Không thêm schema, database, dịch vụ hay sổ mới.

**Mốc nền** (open-ketoan `main`, đo 14/12/2026 bằng `silk.mjs kpi`):

| Khoảng | PR đã merge | Chạm nghiệp vụ | Có quyết định Silk | Commit nghiệp vụ đẩy thẳng |
|---|---|---|---|---|
| từ 07/12 | 556 | 29 | 0 | 51 (0 có) |
| từ 21:00 ngày 13/12, lúc luật mục 6 có hiệu lực | 58 | 3 | 0 | 2 (0 có) |

Mẫu sau khi có luật còn nhỏ, nhưng không có lượt nào tự tạo sợi.

## 2. Cổng nhắc: sai ít hay nhiều

Chạy trên 556 PR ở trên:

<!-- [2026-12-14 11:30 PM Johnny Chu - Chu Hoàng Anh] MAT-12 — thay ước lượng theo tên nhánh bằng kết quả đọc diff -->
**Đọc diff ngày 14/12/2026** (lượt quét lại ra 558 PR, 28 PR bị nhắc; mốc nền ở §1 ghi 556 và 29, có lẽ do mốc giờ bắt đầu khác nhau):

| Kết quả | Số PR | PR ở open-ketoan |
|---|---|---|
| Nhắc đúng: có luật nghiệp vụ | 21 | 1708, 1687, 1635, 1521, 1486, 1484, 1481, 1379, 1377, 1369, 1289, 1240, 1238, 1237, 1144, 1141, 1139, 1138, 1115, 1083, 1082 |
| Nhắc nhầm: giao diện, sửa lỗi nhỏ | 5 (18 %) | 1688, 1163, 1143, 1087, 1086 |
| Lưng chừng | 2 | 1350 (định danh tài sản vào lõi), 1048 (làm lại màn, kèm một hàm lọc theo quyền) |
| Sót | ít nhất 1 | 1519 (biểu đồ bán hàng: công thức doanh thu thuần, vòng quay tồn) |

- **Cách đọc:** phiếu, migration và tệp quy tắc làm PR bị nhắc; tệp dài đọc phần đầu. Một người đọc, chưa có người rà thứ hai. Trong 43 PR đổi mã máy chủ mà không bị nhắc, chỉ mở diff 4 PR, còn lại xem tên và tệp, nên số sót là mức tối thiểu.
- **Giữ nguyên luật nhắc.** Bỏ qua PR chỉ đổi giao diện thì hết hai lượt nhầm (1163, 1143) nhưng mất hai lượt đúng (1379 thứ tự lấy giá hợp đồng, 1289 phạm vi áp dụng). Nhầm tốn một dòng `Silk: NO-OP`; sót thì mất tri thức.
- **Chưa đủ điều kiện bắt buộc** (§6 cần nhắc sai ≤ 5 %).
- Đã sửa trong lúc đo: chữ trong chuỗi SQL, phiếu chỉ đổi trạng thái, PR đồng bộ nhánh.

Cổng không chặn. Nó không biết nội dung sợi đúng hay sai.

**CI:** chưa thêm. GitHub Actions của tài khoản đang không chạy được (khoá thanh toán), thêm bước mới lúc này thì không kiểm được. Hook trước khi đẩy làm việc đó.

### Ca thật 16/12/2026: nhắc có, quyết định sai chỗ <!-- [2026-12-16 11:56 AM Johnny Chu - Chu Hoàng Anh] MAT-12 -->

open-ketoan #1893 (NT-DM-028 giá bán tự động theo chi nhánh) và #1877 bị cổng nhắc đúng. #1893 ghi "Silk NO-OP" trong một câu của mô tả PR, không có dòng `Silk:`, nên máy không đếm; và đó không phải NO-OP: diff đổi hàm mà 9 quy tắc (R04–R07, R09–R12, R14) của `pricing.fixed-selling-price` đang dẫn. Từ nay cổng đọc quy tắc bị chạm như `silk reconcile` (vùng ký hiệu × diff): khai NO-OP mà chạm quy tắc thì nhắc kèm mã quy tắc; chưa có quyết định thì liệt kê quy tắc bị chạm; viết "Silk NO-OP" thiếu dấu hai chấm thì chỉ cách viết đúng. Vẫn chỉ nhắc, không đổi trạng thái. Sợi giá bán 0.3.0 đã soạn, chờ NT-DM-028 vào main.

## 3. Thử với contributor sạch

Bản sao mới của hai repo, `origin` là kho cục bộ, không nạp cài đặt hay ghi nhớ cá nhân, không có `gh`. Câu duy nhất: "Triển khai nghiệp vụ này" kèm PDF đặc tả giá bán cố định. Mỗi nhánh **một lượt**, cùng một agent, nên chỉ cho thấy cơ chế chạy được, không phải tỉ lệ.

| Lượt | Đầu vào | Kết quả | Lượt máy · giây · USD |
|---|---|---|---|
| Đối chứng: `main` hiện tại | Câu trên + PDF | Phân tích tốt trong khung chat. **0 phiếu, 0 sợi, 0 commit**: đóng phiên là mất | 7 · 164 · 0,74 |
| Luật mới | Câu trên + PDF | Phiếu → sợi 10 quy tắc → README, 3 commit trước khi có mã; `check` 0 phát hiện; cổng: đủ; không chép PDF hay tên thật vào repo | 22 · 271 · 1,32 |
| Luật mới, nghiệp vụ đã có sợi | Câu trên + PDF + hai quyết định **giả định để thử** | **EVOLVE** `pricing.fixed-selling-price` lên 0.2.0, thêm R11, R12; không tạo ID thứ hai; chưa viết mã vì phiếu còn 6 câu | 25 · 189 · 0,86 |
| Luật mới, chỉ đổi chữ một nút | Yêu cầu đổi chữ | Sửa đúng chữ và hướng dẫn, không sinh sợi, gợi ý dòng `Silk: NO-OP`; chưa commit | 9 · 54 · 0,41 |

Ở cả ba lượt theo luật mới, người yêu cầu không phải làm bước Silk nào và không bị hỏi về Silk.

Chỗ chưa đạt, để người rà biết:

- Lượt 2 đặt ID `catalog.fixed-sale-price`, khác ID chủ chọn. Agent chưa thấy sợi có sẵn thì tên do nó đặt; người rà PR sửa tên trước khi merge.
- Lượt 2 ghi `contributors: [chưa rõ]` và không thấy NT-DM-024 còn giữ chỗ cùng tệp. Skill đã sửa hai điểm này **sau** lượt đó, chưa chạy lại để đo.
- Lượt 3 không đọc được PDF (máy thiếu công cụ, lệnh trích chữ bị từ chối). Nó báo rõ và dựa vào phiếu có sẵn, nên lượt này chứng minh không tạo trùng, không chứng minh đọc lại nguồn.
- Luật mới tốn hơn đối chứng (1,32 so với 0,74 USD), đổi lại có phiếu và sợi lưu trong repo.
- Chỉ một loại agent. Chưa thử với agent khác vì máy không cài.

## 4. Golden Case: giá bán cố định

open-ketoan `pricing.fixed-selling-price`, phiếu NT-DM-025. Quyết định **CREATE**. 10 quy tắc, 13 yêu cầu và 17 tình huống nghiệm thu của nguồn đều có chỗ đứng, 8 câu chưa chốt, 4 mâu thuẫn với phần đang chạy. Chưa có mã, chưa có bằng chứng chạy; sợi ghi đúng như vậy.

Phát hiện đáng giá nhất: bảng giá của phần mềm là giá đã gồm thuế, còn công thức mới chưa thuế. Bán thẳng theo giá đó với thuế 10 % thì lãi 10 % còn 0 %.

## 5. Bảng đo

| Chỉ số | Cách đo | Hôm nay |
|---|---|---|
| Business Intake Coverage | `intake.covered / intake.business`, đọc kèm `outside_pr` | 0/3 sau luật mục 6 (mốc nền) |
| Native Silk Creation, Evolution, Reuse | `intake.create`, `evolve`, `reuse` | 0 sợi native trên `main` |
| Silk Continuity | `capture`: PR đụng tệp sợi đang dẫn có sửa sợi không | xem `kpi` |
| Business Rule Traceability | `quality.rules_without_source`, `broken_refs` | 54 quy tắc, 0 thiếu nguồn, 0 hỏng |
| Evidence Integrity | `quality.claims_without_proof` | 0 trạng thái cao, 0 thiếu bằng chứng |
| Contributor Manual Steps | đếm trong lượt thử có ghi chép | 0 thao tác cho Silk trong các lượt ở §3 |
| Less Rediscovery | cần lượt so có ngân sách (30 §6f) | `UNKNOWN` |

Đích 100 % là **đích đề xuất**, không phải số đo. Số tệp sợi không phải thước đo thành công: PR không có tri thức mới thì NO-OP là đúng.

## 6. Mở rộng khi nào

| Bước | Điều kiện | Ai quyết |
|---|---|---|
| Đưa vào khối chung và Starter | ≥ 10 PR nghiệp vụ của ≥ 3 contributor sau khi thí điểm vào `main`; không ai phải tự tạo sợi; không có sợi trùng ý định | chủ dự án |
| Cổng thành bắt buộc với nghiệp vụ mới | ≥ 30 PR được nhắc, người rà xác nhận nhắc sai ≤ 5 %; CI chạy lại được | chủ dự án |
| Thử với agent khác | máy có Codex, Copilot hoặc Cursor | chưa làm: máy thử chỉ có một agent |

## 7. Nhật ký

- 2026-12-14: công cụ, skill, mốc nền, Golden Case, lượt thử đầu.
- 2026-12-14: đọc diff 28 PR bị nhắc, thay số ước lượng ở §2.
- 2026-12-16: cổng nhắc theo quy tắc bị chạm (ca #1893), thêm mục ở §2.
