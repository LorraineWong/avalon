<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Avalon Online"></p>
<h1 align="center">PlayAvalonNow · Avalon Online</h1>
<p align="center"><a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt.md">Português</a> · <a href="vi.md"><strong>Tiếng Việt</strong></a> · <a href="ja.md">日本語</a> · <a href="ko.md">한국어</a></p>
<p align="center">Bản chuyển thể không chính thức của <em>The Resistance: Avalon</em> trên trình duyệt dành cho <strong>5–10 người chơi</strong>. Tạo phòng riêng, mời bạn bè và suy luận danh tính ẩn. Miễn phí, không quảng cáo, không cần đăng ký người chơi hay tải xuống.</p>
<p align="center"><a href="https://playavalonnow.com/?lang=vi">Chơi ngay</a> · <a href="https://playavalonnow.com/how-to-play/vi/">Cách chơi</a> · <a href="../README.md">Tài liệu</a> · <a href="https://playavalonnow.com/about/vi/">Giới thiệu</a></p>
<p align="center"><sub>Dự án người hâm mộ độc lập, không được tác giả hoặc nhà phát hành gốc cấp phép hay chứng thực. Hãy ủng hộ trò chơi bàn chính thức.</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=vi"><img src="../screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Áp phích Avalon Online: năm người chơi với vai trò ẩn và thẻ bỏ phiếu chọn đội."></a></p>

<details>
<summary>Thêm ảnh chụp màn hình</summary>

<p align="center"><img src="../screenshots/game-desktop.png" width="900" alt="Ván Avalon: chỗ ngồi quanh bàn tròn, tiến độ nhiệm vụ và bỏ phiếu chọn đội."></p>

<p align="center">
  <img src="../screenshots/game-mobile.png" width="180" alt="Bỏ phiếu chọn đội trên điện thoại.">
  <img src="../screenshots/result-desktop.png" width="580" alt="Kết quả ván chơi và vai trò được tiết lộ.">
</p>
</details>

## Chơi cùng bạn bè

1. Nhập biệt danh và tạo phòng.
2. Chia sẻ liên kết, mã phòng hoặc mã QR.
3. Chọn cấu hình vai trò và bắt đầu khi có 5–10 người tham gia.

Thảo luận trực tiếp hoặc qua cuộc gọi thoại của nhóm. Mỗi người cần một màn hình trình duyệt riêng tư.

## Tính năng

- Đề xuất đội, bỏ phiếu, thẻ nhiệm vụ bí mật, ám sát và chơi lại.
- 17 loại nhân vật, cấu hình vai trò và các mô-đun tùy chọn như Lady of the Lake và Excalibur.
- Giao diện điện thoại và máy tính, chủ đề sáng và tối.
- Mã hóa vai trò và hành động, ghi chú cục bộ, kết nối lại và chuyển chủ phòng chủ động.

## Phát triển cục bộ

Cần **Node.js 24** và **Python 3**. HTML, CSS và JavaScript thuần, không cần framework hay cài gói để chạy trang web. Trình duyệt chủ phòng xử lý trò chơi; Firebase truyền trạng thái.

```sh
git clone https://github.com/LorraineWong/avalon.git
cd avalon
node scripts/prepare-site.mjs
python3 -m http.server 4173 --directory dist
```

Dùng [bản xem trước giao diện ngoại tuyến](http://localhost:4173/dev/ui-preview.html?state=home&lang=vi) với người chơi mô phỏng. Trang chủ thông thường kết nối đến Firebase đang vận hành theo cấu hình.

Chạy `node tests/run-all.mjs` để kiểm tra ngoại tuyến. Xem [hướng dẫn phát triển](../development/DEVELOPMENT.md) và [kiến trúc](../development/ARCHITECTURE.md) để biết thêm.

`site/` chứa trang web; `scripts/` đóng gói; `tests/` và `dev/` cung cấp kiểm tra và xem trước ngoại tuyến; `firebase/` chứa quy tắc cơ sở dữ liệu.

## Ngôn ngữ và đóng góp

Giao diện, hướng dẫn và README có chín ngôn ngữ theo các liên kết phía trên. Tài liệu kỹ thuật chi tiết chủ yếu bằng tiếng Anh và tiếng Trung giản thể.

Hoan nghênh báo lỗi có thể tái hiện, PR có phạm vi rõ ràng và cải thiện bản dịch. Nêu các bước tái hiện; với nội dung chữ, ghi ngôn ngữ và câu thay thế.

[Đóng góp](../../CONTRIBUTING.md) · [Bản địa hóa](../development/LOCALIZATION.md) · [Quy tắc được hỗ trợ](../game/BIG_BOX_RULES.md) · [Mục lục tài liệu](../README.md)

## Dự án và giấy phép

Mã nguồn và tài liệu: [MIT](../../LICENSE). Hình ảnh [không thuộc giấy phép này](../../site/assets/LICENSE.md); xem [NOTICE](../../NOTICE). Quyền đối với trò chơi gốc và giấy phép bên thứ ba được xử lý riêng.

Mã hóa vai trò vẫn dựa trên việc tin cậy trình duyệt chủ phòng. Xem [chính sách bảo mật](../../.github/SECURITY.md) về mô hình đe dọa và báo cáo lỗ hổng riêng tư.

Lorraine Wong tạo và duy trì dự án để việc tổ chức trò chơi cùng bạn bè thuận tiện hơn. Phát triển chủ yếu dùng Claude Code và OpenAI Codex; hình ảnh được tạo bằng GPT. Không dùng hình minh họa thẻ chính thức; việc dùng AI không hàm ý được nhà cung cấp chứng thực.

[Liên hệ](mailto:hello@playavalonnow.com) · [Giới thiệu và hỗ trợ](https://playavalonnow.com/about/vi/) · [Ủng hộ tự nguyện](https://ko-fi.com/lorrainewong) · Ủng hộ không mở khóa tính năng hay lợi thế trong trò chơi.
