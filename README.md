# Starry Hollywood Cards

Game sưu tầm thẻ **ca sĩ · rapper · diễn viên Mỹ** chạy hoàn toàn trên trình duyệt (HTML/CSS/JS thuần), cài được như PWA và triển khai thẳng lên GitHub Pages.

Dự án được chuyển thể từ *Starry C-Drama Cards*: giữ nguyên lõi game (mở thẻ, độ hiếm, bảo hiểm may mắn, nâng sao, bảng xếp hạng, quản lý thẻ, sao lưu) và đổi toàn bộ nội dung sang phong cách Hollywood.

## Tính năng

- Mở 1 hoặc 3 thẻ thuộc sáu bậc thường **R / SR / SSR / UR / LR / MR**; **SP** là cấp đặc biệt riêng, không nằm trong lượt rút thường.
- Bảo hiểm thẻ hiếm: sau 10 lượt liên tiếp không ra SSR trở lên, xác suất tăng dần; lượt thứ 20 được bảo đảm nếu kho có thẻ phù hợp.
- Một lượt mở tự động mỗi 60 phút (tích lũy được); hoàn thành đủ một **bộ sưu tập** được thưởng thêm 15 lượt.
- 3 bộ sưu tập mẫu, 36 thẻ: **Pop Icons** (ca sĩ), **Hip-Hop Royalty** (rapper), **Hollywood A-List** (diễn viên).
- Thư viện của tôi / Khám phá kho thẻ, tìm kiếm theo nghệ sĩ, bộ sưu tập, tác phẩm, lĩnh vực.
- Yêu thích thẻ, nâng sao 1★–5★ (giới hạn level theo sao: Lv.10 → Lv.50).
- Bảng xếp hạng nghệ sĩ (top 100) với điểm thẻ: R 3 · SR 5 · SSR 8 · UR 11 · LR 15 · MR 20 · SP 20 (+2 mỗi thẻ SP).
- Quản lý thẻ: thêm/sửa/ẩn/xóa thẻ, nhập hàng loạt CSV/TSV hoặc dán bảng, sao lưu/khôi phục JSON.
- Tùy chỉnh bảng màu, mật độ hiển thị; hỗ trợ bàn phím và giảm chuyển động.

## Cấu trúc dữ liệu thẻ

Tên trường được giữ nguyên từ dự án gốc để không phải sửa logic; ý nghĩa mới:

| Trường | Ý nghĩa | Ví dụ |
|---|---|---|
| `name` | Tên nghệ sĩ | `Taylor Swift` |
| `movie` | Bộ sưu tập (đủ bộ → thưởng vé) | `Pop Icons` |
| `role` | Tác phẩm tiêu biểu | `1989` |
| `chinese` | Thể loại / lĩnh vực ngắn | `Pop · Country` |
| `style` | `Ca sĩ` · `Rapper` · `Diễn viên` · `Khác` | `Ca sĩ` |
| `gender` | `male` / `female` / `other` | `female` |
| `rarity` | `R` `SR` `SSR` `UR` `LR` `MR` `SP` | `UR` |

Thêm thẻ mẫu mới bằng cách thêm một dòng vào `data/characters.js`, hoặc thêm trực tiếp trong game ở tab **Quản lý thẻ** (lưu trên thiết bị).

Mẫu CSV nhập hàng loạt (tải sẵn trong game):

```csv
Tên nghệ sĩ,Bộ sưu tập,Tác phẩm,Thể loại,Giới tính,Lĩnh vực,Độ hiếm,Ảnh URL
Taylor Swift,Pop Icons,1989,Pop · Country,Nữ,Ca sĩ,SSR,
```

## Chạy thử trên máy

```bash
python3 -m http.server 8000
# mở http://localhost:8000
```

## Triển khai GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → Branch `main` / thư mục `/ (root)`.

## Cân bằng game

Mọi số liệu (tỉ lệ rút, bảo hiểm, nâng sao, EXP, điểm xếp hạng, thời gian hiệu ứng) nằm trong `js/config.js`.

## Mã nguồn

- `index.html` — giao diện và bố cục
- `css/` — giao diện, thẻ, độ hiếm, bộ sưu tập, nâng cấp, bảng xếp hạng
- `data/characters.js` — danh mục thẻ mẫu
- `js/config.js` · `gacha.js` · `rarity.js` — mở thẻ, xác suất, bảo hiểm
- `js/collection.js` · `library.js` · `detail.js` — thư viện, hồ sơ bộ sưu tập/nghệ sĩ
- `js/upgrade.js` · `leaderboard.js` — nâng cấp thẻ, xếp hạng
- `js/storage.js` · `manager.js` · `bulk-import.js` — lưu trữ, quản lý thẻ, nhập hàng loạt
- `js/pwa.js` · `service-worker.js` · `manifest.webmanifest` — PWA và cập nhật

## Dữ liệu & an toàn

- Tiến độ sở hữu, yêu thích, nâng cấp và tùy chỉnh giao diện lưu trong `localStorage`; thẻ cá nhân và ảnh lưu trong IndexedDB. Khóa lưu trữ dùng tiền tố `starry-hollywood-*` để không lẫn với dự án khác cùng tên miền GitHub Pages.
- Hãy dùng chức năng **Sao lưu** trước khi đổi thiết bị hoặc trình duyệt.
- Sau mỗi bản phát hành, tăng `CACHE_NAME` trong `service-worker.js` để trình duyệt nhận đúng phiên bản mới.

## Lưu ý nội dung

Đây là dự án người hâm mộ, phi thương mại. Tên nghệ sĩ và tên tác phẩm chỉ dùng để nhận diện; dự án không liên kết hay được bảo trợ bởi các nghệ sĩ nêu tên. Thẻ mẫu **không dùng ảnh người thật** (hiển thị chữ cái đầu và màu theo lĩnh vực). Nếu bạn gắn ảnh riêng cho thẻ, ảnh chỉ lưu trên thiết bị của bạn và bạn cần có quyền sử dụng ảnh đó.

## Nhật ký

**V1.0.0** — Chuyển thể từ Starry C-Drama Cards sang phong cách Hollywood: kho thẻ ca sĩ/rapper/diễn viên Mỹ, nhãn giao diện mới, biểu tượng mới, khóa lưu trữ mới, bổ sung chấm màu LR/MR trong chú giải độ hiếm, gỡ các mô-đun TMDB/phim không còn dùng.
