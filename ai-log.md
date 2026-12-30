# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 | Đọc `server/index.js` và bộ test hiện có (`tests/*.test.js`), liệt kê các đường API và trường hợp chưa có test. Chọn ít nhất 3 trường hợp quan trọng nhất để viết test giữ hành vi hiện tại (không sửa code ứng dụng), rồi chạy `npm test`. | Liệt kê 7 trường hợp chưa có test và tạo `tests/bookings-characterization.api.test.js` gồm 5 test giữ hành vi (`GET /api/rooms` không `date`, lặp tuần trùng hết trả `409`, hủy bằng `POST` body rỗng, JSON hỏng ở `cancel`/`reschedule`, hủy lịch đã hủy trả `200`). | Chạy `npm test` đạt `32/32 pass` (`evidence/test-before-refactor.txt`), kiểm `git status` chỉ có file test mới, rồi commit trước khi refactor (`cd9d463`). |
| 2 | Tách toàn bộ các đường xử lý lịch (`GET /api/bookings`, `POST /api/bookings`, `PATCH/POST /api/bookings/:id/cancel`, `PATCH /api/bookings/:id/reschedule`) từ `server/index.js` sang `server/bookings.js`. Giữ nguyên 100% hành vi hiện tại (kể cả hành vi lạ đã ghi nhận), tuyệt đối không sửa bất kỳ file test nào. | Tạo `server/bookings.js` export `handleBookingRoutes(request, response, url, {db, send})` và rút gọn `server/index.js` chỉ còn `/api/health`, `/api/rooms`, ủy quyền sang `handleBookingRoutes`, và phục vụ frontend tĩnh. | Chạy `npm test` đạt nguyên `32/32 pass` (`evidence/test-after-refactor.txt`), kiểm `git diff -- tests` rỗng, đọc `git show --stat` (`evidence/refactor-diff-stat.txt`) chỉ đổi 2 file `server/bookings.js` và `server/index.js`. |
| 3 | Kiểm tra build giao diện và chạy thử luồng đặt lịch đơn, hủy một lịch, đặt chuỗi lặp 3 tuần và hủy chuỗi lặp trên máy chủ sau refactor. | Build frontend bằng Vite thành công (`evidence/web-build.txt`) và chạy kịch bản kiểm thử cả 4 thao tác trên server thật (`evidence/web-flow-verify.txt`). | Đọc log kiểm tra thấy `GET /` trả `200 text/html`, đặt đơn `201`, hủy đơn `200` (1 ID), đặt chuỗi lặp `201` (3 buổi), hủy chuỗi lặp `200` (3 ID). |

## 2. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Không có chỗ lệch hành vi hay sửa nhầm file test trong quá trình refactor.
- Phát hiện bằng cách nào: So sánh trực tiếp số lượng test trước/sau (`32/32`), kiểm tra `git diff cd9d463..160eb67 -- tests` (rỗng), và đối chiếu từng dòng trong `server/bookings.js` với bản gốc của `server/index.js`.
- Đã xử lý và kiểm lại ra sao: Ghi nhận các hành vi lạ (hủy lại lịch đã hủy vẫn trả `200`, đặt ngày quá khứ chưa chặn) vào `answers.md` thay vì tiện tay sửa trong commit refactor, giữ đúng kỷ luật tách biệt refactor và sửa lỗi.
