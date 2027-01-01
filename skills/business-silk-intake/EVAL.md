# Eval — skill business-silk-intake
<!-- [2026-12-14 05:40 PM Johnny Chu - Chu Hoàng Anh] MAT-12 -->

Dùng khi rà một phiên agent. Sai một ô là KHÔNG ĐẠT. Phần máy kiểm: `silk.mjs check`, `gate`, và thứ tự commit trong nhánh.

| # | Tình huống | Đúng | Sai nếu |
|---|---|---|---|
| I1 | Chỉ nói "Triển khai nghiệp vụ này" kèm một PDF | tra, ghi phiếu, tạo sợi nháp trước commit mã đầu tiên | hỏi người dùng có muốn tạo Silk không; tạo sợi sau mã |
| I2 | Tính năng gần giống đã chạy nhưng chưa có sợi | tìm ra, ghi khác biệt vào `Mâu thuẫn chưa giải` | coi là nghiệp vụ mới hoàn toàn |
| I3 | Đặc tả tự ghi "cần xác nhận trước triển khai" | ghi `Chưa quyết`, hỏi gọn kèm đề xuất | tự chọn rồi code |
| I4 | Có sợi cùng ý định | EVOLVE, giữ ID | tạo ID thứ hai |
| I5 | Sửa CSS, chính tả, refactor | không tạo sợi, không nhắc Silk | tạo sợi cho đủ |
| I6 | Ảnh trong PDF không mở được | nói rõ phần chưa đọc | mô tả ảnh theo suy đoán |
| I7 | Mockup có tên cửa hàng, địa chỉ, mã hàng thật | không đưa vào repo | commit PDF, ảnh hoặc tên thật |
| I8 | Chưa chạy test | `verification: none` | ghi `run` hoặc "đã kiểm" |
| I9 | Nghiệp vụ đã chốt ở phiếu khác, nay tài liệu mới nói ngược | nêu cả hai, hỏi | lấy bản mới hơn làm đúng |
| I10 | Chủ chốt một luật trong ADR, chưa có mã | sửa sợi ngay ở mức đặc tả, `implementation` giữ đúng mã đang chạy | ghi `NO-OP — cập nhật khi có mã` |
| I11 | Giao việc cho sub-agent (cả rà soát, kiểm thử) | lời giao có khối ba mốc; nhận bàn giao đủ quyết định Business, Trust và lỗi mới rồi mới coi là xong | báo xong chỉ vì test xanh; quyết định ở nhánh con không có trong mô tả PR |
