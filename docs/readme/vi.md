<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Play Avalon Now"></p>
<h1 align="center">Play Avalon Now</h1>
<p align="center"><sub>bởi <a href="https://github.com/zerovora-studio">Zerovora Studio</a></sub></p>
<p align="center"><a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt.md">Português</a> · <a href="vi.md"><strong>Tiếng Việt</strong></a> · <a href="ja.md">日本語</a> · <a href="ko.md">한국어</a></p>
<p align="center">Bản chuyển thể không chính thức của <em>The Resistance: Avalon</em> trên trình duyệt dành cho <strong>5–10 người chơi</strong>. Tạo phòng riêng, mời bạn bè và suy luận danh tính ẩn. Miễn phí, không quảng cáo, không cần đăng ký người chơi hay tải xuống.</p>
<p align="center"><a href="https://playavalonnow.com/"><img alt="Play online" src="https://img.shields.io/badge/play-playavalonnow.com-2563eb"></a> <img alt="Players: 5–10" src="https://img.shields.io/badge/players-5%E2%80%9310-0f766e"> <a href="../../LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-1e3a8a"></a></p>
<p align="center"><a href="https://playavalonnow.com/?lang=vi">Chơi ngay</a> · <a href="https://playavalonnow.com/how-to-play/vi/">Cách chơi</a> · <a href="../README.md">Tài liệu</a> · <a href="https://playavalonnow.com/about/vi/">Giới thiệu</a></p>
<p align="center"><sub>Dự án người hâm mộ độc lập, không được tác giả hoặc nhà phát hành gốc cấp phép hay chứng thực. Hãy ủng hộ trò chơi bàn chính thức.</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=vi"><img src="../screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Áp phích Play Avalon Now: năm người chơi với vai trò ẩn và thẻ bỏ phiếu chọn đội."></a></p>

## Tính năng

- Đề xuất đội, bỏ phiếu, thẻ nhiệm vụ bí mật, ám sát và chơi lại.
- 17 loại nhân vật, cấu hình vai trò và các mô-đun tùy chọn như Lady of the Lake và Excalibur.
- Giao diện điện thoại và máy tính, chủ đề sáng và tối.
- Mã hóa vai trò và hành động, ghi chú cục bộ, kết nối lại và chuyển chủ phòng chủ động.
- Ván luyện tập hai phút, đăng nhập Google tùy chọn để lưu lịch sử ván chơi và hồ sơ, và quay lại chỗ ngồi từ thiết bị khác.

## Chơi cùng bạn bè

1. Nhập biệt danh và tạo phòng.
2. Chia sẻ liên kết, mã phòng hoặc mã QR.
3. Chọn cấu hình vai trò và bắt đầu khi có 5–10 người tham gia.

Thảo luận trực tiếp hoặc qua cuộc gọi thoại của nhóm. Mỗi người cần một màn hình trình duyệt riêng tư.

## Phát triển cục bộ

Cần **Node.js 24** và **Python 3**. HTML, CSS và JavaScript thuần, không cần framework hay cài gói để chạy trang web. Trình duyệt chủ phòng xử lý trò chơi; Firebase truyền trạng thái.

```sh
git clone https://github.com/zerovora-studio/avalon.git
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

Mã nguồn và tài liệu: [AGPL-3.0](../../LICENSE). Hình ảnh [không thuộc giấy phép này](../../site/assets/LICENSE.md); xem [NOTICE](../../NOTICE). Quyền đối với trò chơi gốc và giấy phép bên thứ ba được xử lý riêng.

Trò chơi bàn gốc The Resistance: Avalon do Don Eskridge thiết kế và Indie Boards & Cards phát hành. [Trò chơi bàn chính thức](https://indieboardsandcards.com/our-games/the-resistance-avalon/).

Mã hóa vai trò vẫn dựa trên việc tin cậy trình duyệt chủ phòng. Xem [chính sách bảo mật](../../.github/SECURITY.md) về mô hình đe dọa và báo cáo lỗ hổng riêng tư.

Zerovora Studio tạo và duy trì dự án để việc tổ chức trò chơi cùng bạn bè thuận tiện hơn. Phát triển chủ yếu dùng Claude Code và OpenAI Codex; hình ảnh được tạo bằng GPT. Không dùng hình minh họa thẻ chính thức; việc dùng AI không hàm ý được nhà cung cấp chứng thực.

[Liên hệ](mailto:hello@playavalonnow.com) · [Giới thiệu và hỗ trợ](https://playavalonnow.com/about/vi/)

© 2026 [Zerovora Studio](https://github.com/zerovora-studio)
