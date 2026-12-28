# US STAR CARDS

**US STAR CARDS** là trò chơi sưu tầm và quản lý thẻ nghệ sĩ chạy trực tiếp trên trình duyệt, xây dựng bằng HTML, CSS và JavaScript thuần. Dự án hỗ trợ máy tính và điện thoại, có thể cài đặt như PWA và triển khai trên GitHub Pages.

Người chơi có thể mở thẻ nghệ sĩ, xây dựng bộ sưu tập cá nhân, thêm ảnh và âm thanh, chơi các trò chơi nhỏ, theo dõi bảng xếp hạng và sao lưu dữ liệu của mình.

## Các khu vực chính

### 1. Mở thẻ

- Mở một thẻ hoặc mở nhanh ba thẻ.
- Thẻ có hai bậc hiển thị chính: **Bình thường (R)** và **Đặc biệt (SSR)**.
- Hệ thống có cơ chế bảo hiểm (pity): sau 10 lượt liên tiếp chưa nhận thẻ Đặc biệt, cơ hội nhận thẻ Đặc biệt được điều chỉnh tăng dần; mốc 20 lượt bảo đảm nhận thẻ Đặc biệt nếu kho có thẻ phù hợp.
- Có thể lọc nghệ sĩ theo giới tính trong Cài đặt.
- Khi mở ba thẻ, trò chơi hiển thị phần tổng kết các thẻ nhận được.
- Hoàn thành bộ sưu tập nghệ sĩ có thể nhận thêm vé theo quy tắc trong game.

### 2. Câu hỏi đoán sản phẩm khi mở thẻ

Đây là thử thách tùy chọn, độc lập với thao tác mở thẻ:

1. Khi vào trang Mở thẻ, người chơi được hỏi có muốn tham gia thử thách hay không.
2. Nhấn **Có** để hệ thống chọn trước thẻ kế tiếp và tạo bốn lựa chọn sản phẩm: một đáp án đúng lấy từ thẻ đó và ba đáp án nhiễu lấy từ dữ liệu thẻ khác.
3. Người chơi chọn đáp án rồi nhấn **Mở thẻ**. Hệ thống mở đúng thẻ đã dùng để tạo câu hỏi và chỉ kiểm tra kết quả sau khi thẻ được lật.
4. Sau khi hiện kết quả đúng/sai, hệ thống chuẩn bị câu hỏi cho thẻ tiếp theo nếu thử thách vẫn được bật.
5. Nhấn **Đóng** để dừng thử thách; các lượt mở thẻ sau đó hoạt động bình thường cho đến khi người chơi chủ động nhấn **Có** lần nữa.

Nếu dữ liệu hiện có không đủ để tạo ba đáp án nhiễu khác nhau, người chơi vẫn có thể mở thẻ bình thường.

### 3. Đoán bài hát

- Trò chơi phát một đoạn âm thanh để người chơi đoán tên bài hát.
- Nguồn bài hát có thể liên kết với âm thanh của thẻ hoặc được thêm từ tệp âm thanh riêng, tùy lựa chọn nhập trong giao diện.
- Người chơi nghe, xem đáp án rồi tự xác nhận mình đoán đúng hay sai.
- Một bài hát được đánh dấu **Đã thành thạo** sau khi được xác nhận đúng đủ **5 lần**.
- Dữ liệu bài hát và tiến độ được lưu riêng trong kho dữ liệu của trình duyệt.\n- Trình phát nhạc có các nút **Quay danh sách**, **Phát ngẫu nhiên** (xáo trộn không lặp: mỗi bài đủ điều kiện chỉ phát một lần trong một chu kỳ; hết chu kỳ sẽ tự xáo trộn lại, kể cả khi chế độ lặp đang tắt), **Bài hát trước**, **Phát/Tạm dừng**, **Bài hát tiếp theo**, **Lặp lại** (tắt/lặp toàn bộ/lặp một bài) và bánh răng cài đặt phạm vi lặp: toàn bộ danh sách hoặc chỉ các nghệ sĩ được chọn. Hai nút **Bài hát trước/Tiếp theo** di chuyển qua lại theo lịch sử nghe; khi chọn một bài mới sau khi quay lại lịch sử, phần lịch sử phía trước sẽ được tạo lại từ lựa chọn mới.
- Trong mục **Hưởng thụ âm nhạc**, nút **Quay danh sách** chọn ngẫu nhiên một bài trong danh sách đủ điều kiện; cài đặt phạm vi gồm **Tất cả nghệ sĩ** hoặc **Chọn nghệ sĩ**; lựa chọn nghệ sĩ được lưu trên thiết bị. Danh sách bài hát phân biệt nguồn **Đĩa/Thẻ** (không có nút xóa); mục **Sửa đĩa** hiển thị toàn bộ bài hát có nguồn **Đĩa** (không gắn với thẻ nghệ sĩ) và cho phép chỉnh sửa hoặc xóa từng đĩa. Chỉnh sửa đĩa dùng biểu mẫu cùng giao diện Thêm nhạc, giữ audio/ảnh hiện tại nếu không chọn tệp thay thế. Biểu mẫu Thêm nhạc có trường Tên nghệ sĩ ngay dưới Tên audio; trường này được tự điền khi nhận diện được nghệ sĩ từ tên tệp và cho phép người dùng chỉnh sửa trước khi lưu. Hai danh sách được làm mới sau khi thư viện IndexedDB tải xong để tránh trạng thái danh sách nhạc có dữ liệu nhưng mục Sửa đĩa vẫn trống.
- Khi nhập tệp, trò chơi dùng mã SHA-256 để nhận diện và bỏ qua âm thanh trùng nội dung.

### 4. Siêu trí nhớ

- Trò chơi ghép các cặp thẻ giống nhau.
- Mỗi ván sử dụng **12 cặp** thẻ được chọn từ kho nghệ sĩ hiện có.
- Người chơi lật hai thẻ mỗi lượt; nếu hai thẻ không khớp, chúng sẽ úp lại theo cơ chế của trò chơi.
- Trò chơi theo dõi số lượt và số cặp đã tìm được; kỷ lục được lưu trên thiết bị.

### 5. Bộ sưu tập

- Xem các thẻ đã sở hữu và thông tin chi tiết của từng thẻ.
- Theo dõi số lượng thẻ, thẻ trùng và tiến độ sưu tầm.
- Mở hồ sơ nghệ sĩ và xem thông tin thẻ.
- Thẻ có thể chứa ảnh và âm thanh do người chơi thêm vào.

### 6. Xếp hạng

Bảng xếp hạng nghệ sĩ có hai cách tính riêng:

- **Thẻ Đặc biệt đã mở**: dựa trên số lần người chơi nhận được thẻ Đặc biệt của nghệ sĩ.
- **Đoán sản phẩm chính xác**: dựa trên số lần người chơi chọn đúng sản phẩm trong thử thách ở trang Mở thẻ.

Có thể lọc danh sách theo giới tính và tìm kiếm nghệ sĩ.

### 7. Quản lý thẻ

- Thêm thẻ mới, chỉnh sửa thẻ, ẩn hoặc xóa thẻ.
- Nhập nhiều thẻ bằng CSV/TSV hoặc dán dữ liệu dạng bảng.
- Hỗ trợ lưu thông tin nghệ sĩ, sản phẩm, thể loại/lĩnh vực, năm sinh, năm chụp, độ hiếm, ảnh và âm thanh theo các trường có trong biểu mẫu.
- Trong **Thêm thẻ**, khi chọn tệp âm thanh, hệ thống quét tên tệp để nhận diện nghệ sĩ đã có và tự điền vào trường **Tên nghệ sĩ** vốn có ở đầu biểu mẫu; không tạo thêm trường tên nghệ sĩ riêng cho audio.
- Có thể thêm ảnh từ thiết bị; ảnh và âm thanh cá nhân được lưu trong dữ liệu của trình duyệt.
- Có chức năng gợi ý/autocomplete một số trường để hỗ trợ nhập liệu.
- Quy tắc thẻ Đặc biệt được quản lý theo nghệ sĩ trong kho thẻ.

### 8. Cài đặt

- Hiển thị phiên bản trò chơi (ví dụ `v170`) và có nút kiểm tra/cài đặt bản cập nhật mới ngay trong Cài đặt; thao tác cập nhật không xóa dữ liệu người chơi.
- Chọn giao diện màu.
- Chọn bộ lọc giới tính nghệ sĩ.
- Bật hoặc tắt tự phát âm thanh khi mở thẻ.
- Bật hoặc tắt cơ chế tránh mở lặp thẻ trong chu kỳ rút, nếu tùy chọn này khả dụng trong phiên bản hiện tại.
- Theo dõi dung lượng lưu trữ được giao diện hỗ trợ hiển thị.

## Dữ liệu thẻ

Dữ liệu thẻ mẫu nằm trong `data/characters.js`. Các trường dữ liệu có nguồn gốc từ cấu trúc dự án ban đầu nên một số tên trường trong mã không trùng hoàn toàn với nhãn hiển thị trên giao diện.

| Trường trong mã | Ý nghĩa sử dụng |
|---|---|
| `name` | Tên nghệ sĩ |
| `movie` | Năm sinh trong cấu trúc thẻ hiện tại |
| `role` | Tên sản phẩm/tác phẩm gắn với thẻ |
| `chinese` | Thể loại hoặc thông tin mô tả ngắn |
| `style` | Lĩnh vực nghệ sĩ, ví dụ ca sĩ, rapper, diễn viên |
| `gender` | Giới tính dùng cho bộ lọc |
| `rarity` | Bậc thẻ: `R` hoặc `SSR` |

Các trường bổ sung như năm chụp, ảnh, âm thanh và dữ liệu cá nhân được xử lý trong phần quản lý/lưu trữ thẻ.

## Lưu trữ và sao lưu

- Tiến độ chơi, số thẻ sở hữu, kết quả đoán sản phẩm và tùy chọn giao diện được lưu trên thiết bị bằng `localStorage`.
- Thẻ cá nhân, dữ liệu chỉnh sửa thẻ, ảnh và âm thanh được lưu bằng IndexedDB.
- Dữ liệu không tự động đồng bộ giữa các thiết bị hoặc trình duyệt. Muốn chuyển dữ liệu, hãy dùng chức năng **Sao lưu** trên thiết bị nguồn và **Khôi phục** trên thiết bị đích.
- Nên giữ bản sao lưu gốc cho đến khi đã kiểm tra đầy đủ thẻ, ảnh và âm thanh sau khi khôi phục.
- Dự án không cần tài khoản hoặc máy chủ cơ sở dữ liệu để chạy các tính năng cốt lõi.

## Chạy thử trên máy tính

Yêu cầu Python 3 (hoặc một máy chủ tĩnh tương đương):

```bash
python3 -m http.server 8000
```

Mở địa chỉ `http://localhost:8000` trong trình duyệt.

## Triển khai GitHub Pages

1. Mở **Settings → Pages** trong repository.
2. Chọn **Deploy from a branch**.
3. Chọn nhánh `main` và thư mục `/ (root)`.
4. Lưu cấu hình và chờ GitHub Pages triển khai.

Trang đang được triển khai tại:  
https://tuannam2410701.github.io/US-STAR-CARDS/

## Cấu trúc mã nguồn

| Tệp/thư mục | Vai trò |
|---|---|
| `index.html` | Cấu trúc giao diện và thứ tự nạp các mô-đun |
| `css/` | Giao diện, bố cục, thẻ và hiệu ứng |
| `data/characters.js` | Dữ liệu thẻ mẫu |
| `js/config.js` | Cấu hình độ hiếm, pity, EXP và điểm xếp hạng |
| `js/gacha.js` | Mở thẻ, câu hỏi đoán sản phẩm và mở nhiều thẻ |
| `js/rarity.js` | Xử lý bậc thẻ và xác suất |
| `js/collection.js`, `js/library.js`, `js/detail.js` | Bộ sưu tập, thư viện và hồ sơ chi tiết |
| `js/song-game.js` | Trò chơi đoán bài hát |
| `js/super-memory.js` | Trò chơi Siêu trí nhớ |
| `js/leaderboard.js` | Bảng xếp hạng |
| `js/manager.js`, `js/bulk-import.js` | Quản lý thẻ và nhập dữ liệu hàng loạt |
| `js/state.js`, `js/storage.js` | Trạng thái, lưu trữ cục bộ và IndexedDB |
| `js/upgrade.js` | Nâng cấp thẻ |
| `js/app.js`, `js/main.js`, `js/utils.js` | Điều hướng, khởi tạo và tiện ích dùng chung |
| `js/pwa.js`, `service-worker.js`, `manifest.webmanifest` | Cài đặt PWA và bộ nhớ đệm ngoại tuyến |

## Lưu ý quan trọng khi cập nhật website và cache

Mỗi khi có thay đổi mã nguồn và phát hành phiên bản mới của website, **bắt buộc tăng phiên bản cache trong `service-worker.js`** để trình duyệt nhận diện đây là một bản phát hành mới:

1. Tìm dòng `const CACHE_NAME = "starry-hollywood-shell-v166";`.
2. Tăng số phiên bản lên một bậc cho lần cập nhật tiếp theo, ví dụ `v151` → `v152`. Không giữ nguyên tên cache cũ sau khi đã sửa website.
3. Commit và đẩy toàn bộ thay đổi lên nhánh đang triển khai GitHub Pages.
4. Chờ GitHub Pages cập nhật. Trình duyệt sẽ phát hiện service worker mới và hiển thị thông báo để người dùng chủ động cập nhật, sau đó tải lại trang để dùng phiên bản mới.

Nếu một tệp CSS hoặc JavaScript có tham số phiên bản riêng trong `index.html` (dạng `?v=...`), hãy cập nhật tham số đó khi cần buộc trình duyệt tải lại riêng tệp tương ứng.

**Quan trọng:** Chỉ tăng tên cache để làm mới mã nguồn và giao diện; không xóa `localStorage` hoặc IndexedDB. Đây là nơi lưu bộ sưu tập, thẻ cá nhân, ảnh, âm thanh và tiến độ của người chơi.

Phiên bản cache hiện tại của dự án: `starry-hollywood-shell-v178`.

## Lưu ý nội dung

Đây là dự án người hâm mộ, phi thương mại. Tên nghệ sĩ và tên tác phẩm chỉ nhằm mục đích nhận diện; dự án không liên kết hay được bảo trợ bởi các nghệ sĩ được nhắc đến. Thẻ mẫu không sử dụng ảnh người thật. Người chơi tự thêm ảnh hoặc âm thanh cần bảo đảm mình có quyền sử dụng các nội dung đó.
