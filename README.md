# Tơ Hồng — đăng ký hẹn hò & mai mối

Web tĩnh (HTML/CSS/JS thuần, không cần build):

- `index.html` — trang đăng ký cho người lạ (3 bước: Về bạn → Bạn tìm ai → Liên hệ, có ô đồng ý).
- `admin.html` — trang ban mai mối: đăng nhập, lọc hồ sơ, ghi chú, đổi trạng thái, gợi ý ghép đôi có điểm, theo dõi các cặp.
- `core.js` — kiểm tra dữ liệu + chấm điểm hợp nhau (test: `npm test`).
- `store.js` — Firestore; khi `firebase-config.js` để trống thì chạy **chế độ thử** (localStorage).
- `firestore.rules` — ai cũng gửi được hồ sơ (chỉ tạo, đúng khuôn), chỉ UID admin được đọc/sửa/xoá.

## Chạy thử trên máy

```sh
python3 -m http.server 8080
# mở http://localhost:8080/ và http://localhost:8080/admin.html (bấm "Thêm 12 hồ sơ mẫu")
```

## Nối Firebase

1. Firebase Console → tạo project → Firestore Database (asia-southeast1) → Authentication bật Email/Password, thêm tài khoản admin.
2. Project settings → Your apps → Web app → dán config vào `firebase-config.js`.
3. Copy UID của tài khoản admin vào `firestore.rules` rồi deploy: `npx -y firebase-tools@15 deploy --only firestore:rules --project <id>`.
4. Đăng lên GitHub Pages hoặc Firebase Hosting.

## Điểm ghép đôi (0–100)

Chỉ gợi ý khi giới tính khớp **hai chiều**. Tuổi nằm trong mong muốn của mỗi bên: 15 điểm/bên (lệch ≤2 tuổi: 6). Cùng tỉnh: 20 (hoặc 10 nếu cả hai không ưu tiên cùng tỉnh). Cùng mục tiêu: 25 (nghiêm túc ↔ kết hôn: 15). Mỗi sở thích chung: 5, tối đa 20.

## Lưu ý

- Hồ sơ là dữ liệu cá nhân nhạy cảm: chỉ chia sẻ số liên lạc khi cả hai đồng ý, xoá hồ sơ khi người đăng ký yêu cầu.
- Rules không chặn được spam theo tần suất; nếu bị spam, bật Firebase App Check.
