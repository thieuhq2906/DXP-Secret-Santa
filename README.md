# 🎄 DXP Secret Santa — Web Bốc Thăm Trao Quà Giáng Sinh

Trang web Secret Santa theo phong cách & bộ nhận diện Giáng Sinh của **DXP (Digital Transformation Project)**.

## ✨ Tính năng chính
- **Bốc thăm công bằng 100% (Derangement chuẩn toán học)**:
  - Ghép cặp ngẫu nhiên bảo mật ở phía máy chủ (`server.ps1`).
  - **Không bao giờ trùng chính mình** và **không bao giờ trùng người nhận** (mỗi người tặng đúng 1 người, nhận từ đúng 1 người).
  - Trình duyệt **không bao giờ** nhận bảng ghép cặp, tránh soi F12.
- **Khóa tự động sau 1 lần mở (Chống xem trộm)**:
  - Có bước xác nhận danh tính trước khi mở hộp quà.
  - Sau khi mở xong hộp quà bí mật, ô tên tự động chuyển sang trạng thái **🔒 Đã bốc thăm** và bị khóa trên **tất cả thiết bị** theo thời gian thực.
- **Bảng Quản Trị (Host) — Mã PIN mặc định: `2026`**:
  - Chỉnh sửa danh sách thành viên (mặc định đang có 15 người từ `1` đến `15`, có thể đổi sang tên thật bất cứ lúc nào).
  - Xem tiến độ ai đã bốc / chưa bốc.
  - **Cho mở lại 1 người**: Nếu ai đó lỡ tắt nhầm trước khi kịp chụp màn hình, Host có thể mở khóa lại riêng người đó (giữ nguyên người nhận cũ mà Host **không** bị lộ bí mật).
  - Xáo trộn & bốc thăm lại toàn bộ.

## 🚀 Cách chạy & Chia sẻ 1 link chung cho mọi thiết bị

### Cách 1: Cùng mạng Wi-Fi / Mạng công ty (LAN)
1. Nhấp đúp file **`START_SECRET_SANTA.bat`**.
2. Cửa sổ sẽ hiển thị:
   - Link mở trên máy bạn: `http://localhost:8080`
   - Link gửi anh em cùng Wi-Fi: `http://<IP-máy-bạn>:8080`

### Cách 2: Truy cập từ MỌI thiết bị & MỌI mạng (4G/5G, Wi-Fi khác nhau)
1. Chạy **`START_SECRET_SANTA.bat`** (để mở server).
2. Nhấp đúp file **`SHARE_PUBLIC_LINK.bat`**.
3. Copy đường dẫn `https://xxxx.lhr.life` hiện ra và gửi vào nhóm chat — tất cả anh em trên điện thoại, laptop ở bất kỳ đâu đều vào chung 1 link và đồng bộ khóa tự động theo thời gian thực!
