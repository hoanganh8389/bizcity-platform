# Bảng điểm chất lượng mã — sổ tập trung

<!-- Tệp SINH bởi `node tools/code-quality-check.mjs board` từ ledger/code-quality/<repo>/*.json (bizcity_verification_run@1). Không sửa tay; npm test chạy board --check. -->

Mỗi dòng là **lượt quét đủ mới nhất** của một repo (chuẩn [`bizcity_code_quality@1`](../../docs/standard/BIZCITY-CODE-QUALITY-v1.md) §5b). "So lượt trước" chỉ hợp lệ khi cùng chính sách (`profile`); khác thì ghi "khác chính sách". Chi tiết từng phát hiện ở sổ nợ của repo, không chép về đây.

| Repo | Lượt | Commit | Chính sách | Kết quả | Phát hiện | Sổ nợ | Mới | Tăng | Trả | So lượt trước |
|---|---|---|---|---|---:|---:|---:|---:|---:|---|
| open-ketoan | 2026-12-10 (1 lượt) | 0ea3a391 | 2026-12-10.pilot-1 | PASS | 3.356 | 3.356 | 0 | 0 | 0 | lượt đầu |
| open-silk | 2026-12-10 (1 lượt) | 881696ec | 2026-12-10.pilot-1 | PASS | 877 | 877 | 0 | 0 | 0 | lượt đầu |

## Theo luật (lượt mới nhất)

| Luật | open-ketoan | open-silk |
|---|---:|---:|
| depcruise:no-circular | 64 | 21 |
| eslint:complexity | 1.486 | 393 |
| eslint:max-depth | 193 | 65 |
| eslint:max-lines-per-function | 571 | 84 |
| eslint:max-params | 277 | 96 |
| eslint:sonarjs.cognitive-complexity | 560 | 181 |
| jscpd:clone | 205 | 37 |
