# Bài 09: Tách phần lịch ra file riêng (`server/bookings.js`)

## 1. Các đường API và trường hợp chưa có test trước khi refactor

Đối chiếu `server/index.js` với `tests/booking.api.test.js` và `tests/safety.api.test.js` ở mốc ban đầu (27 test):

| STT | Đường API | Trường hợp chưa có test | Đã chọn viết test? |
| :-: | :--- | :--- | :-: |
| 1 | `GET /api/rooms` | Gọi không kèm `?date=` (trả danh sách phòng sắp theo `id`, không có trường `bookedSlots`) | Có |
| 2 | `POST /api/bookings` | Đặt lặp hằng tuần (`repeatWeekly: true`) khi **tất cả** các tuần đều trùng lịch -> trả `409` (`Tất cả các tuần được chọn đều đã có lịch đặt`) | Có |
| 3 | `POST /api/bookings/:id/cancel` | Hủy lịch bằng phương thức `POST` kèm body rỗng `""` (mặc định `scope = 'single'`) | Có |
| 4 | `PATCH /api/bookings/:id/cancel` & `PATCH /api/bookings/:id/reschedule` | Gửi JSON hỏng (`{bad`) -> trả `400` (`Dữ liệu không hợp lệ`) | Có |
| 5 | `PATCH /api/bookings/:id/cancel` | Hủy một lịch đã ở trạng thái `cancelled` -> giữ nguyên hành vi hiện tại (`200`, `cancelledIds: []`) | Có |
| 6 | `GET /api/bookings` | Gọi không kèm `?owner=` để lấy lịch của mọi người theo thứ tự `date, start_time, id` | Ghi nhận |
| 7 | `GET /api/...` (đường không tồn tại) | Trả `404 {"error":"Không tìm thấy"}` | Ghi nhận |

- Đã viết **5 test giữ hành vi** trong `tests/bookings-characterization.api.test.js` và commit **trước** khi refactor (commit `cd9d463`).

## 2. Hành vi lạ ghi nhận (không sửa trong commit refactor)

1. Hủy một lịch tương lai đã ở trạng thái `cancelled` vẫn trả `200` với `cancelledIds: []` thay vì trả `409`.
2. `POST /api/bookings` chưa chặn đặt lịch vào ngày đã qua và chưa giới hạn kích thước request body.
3. Theo đúng quy tắc refactor an toàn, toàn bộ các hành vi này chỉ được ghi lại, **không thay đổi** trong commit tách `server/bookings.js`.

## 3. So sánh số test trước/sau và danh sách file đổi

- **Mốc ban đầu (`chore: starting point`):** 27 test (`27 pass, 0 fail`).
- **Trước refactor (sau commit `cd9d463`):** **32 test** (`32 pass, 0 fail`, lưu tại `evidence/test-before-refactor.txt`).
- **Sau refactor (commit `160eb67`):** **32 test** (`32 pass, 0 fail`, lưu tại `evidence/test-after-refactor.txt`).
- **Kiểm tra file test trong commit refactor:** `git diff cd9d463..160eb67 -- tests` hoàn toàn rỗng (không sửa bất kỳ file test nào).
- **Danh sách file đổi trong commit refactor (`evidence/refactor-diff-stat.txt`):**

```text
 server/bookings.js | 238 +++++++++++++++++++++++++++++++++++++++++++++++++++++
 server/index.js    | 205 +--------------------------------------------
 2 files changed, 241 insertions(+), 202 deletions(-)
```

## 4. Kiểm tra web sau refactor (đặt, hủy một lịch, hủy một chuỗi lặp)

- Build giao diện frontend bằng `npm run build` thành công không lỗi (`evidence/web-build.txt`).
- Khởi chạy máy chủ `server/index.js` phục vụ giao diện `/` (`HTTP 200 text/html`) và thực hiện đủ 4 thao tác (`evidence/web-flow-verify.txt`):
  1. Đặt một lịch đơn (`POST /api/bookings`) -> `201 {"ok":true}`.
  2. Hủy lịch đơn đó (`PATCH /api/bookings/:id/cancel`, `scope: "single"`) -> `200`, `status: "cancelled"`, `cancelledIds` chứa đúng ID lịch.
  3. Đặt chuỗi lặp 3 tuần (`repeatWeekly: true, weeks: 3`) -> `201`, `createdCount: 3`, tạo `seriesId` chung.
  4. Hủy chuỗi lặp (`scope: "following"` từ buổi đầu) -> `200`, `cancelledIds` chứa đủ 3 ID của chuỗi.
