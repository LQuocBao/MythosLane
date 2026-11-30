# Hướng dẫn triển khai Mythos Lane lên VPS Ubuntu (Chi tiết từ A – Z)

## 1. Cấu hình VPS khuyến nghị
- **Hệ điều hành**: Ubuntu 22.04 LTS hoặc 24.04 LTS
- **CPU**: Tối thiểu **2 Core**
- **RAM**: Tối thiểu **2 GB** *(khuyên dùng **4 GB RAM** để build và chịu tải Facebook mượt mà)*
- **Ổ cứng**: **30 GB SSD NVMe** trở lên
- **Vị trí Server**: Singapore hoặc Australia (Úc) — gần Database Supabase (`ap-southeast-2` Sydney) và độc giả Úc.

---

## 2. Cài đặt môi trường tự động trên VPS

Đăng nhập SSH vào VPS (bằng PowerShell hoặc PuTTY):
```bash
ssh root@<IP_VPS_CUA_BAN>
```

Chạy lệnh tải repo và chạy script cài đặt tự động (tự cài Node.js 22, PM2, Nginx, Certbot SSL, Firewall và Swap 2GB):
```bash
git clone https://github.com/LQuocBao/MythosLane.git /var/www/mythoslane
bash /var/www/mythoslane/deploy/setup-vps.sh
```

---

## 3. Tạo file biến môi trường `.env`

```bash
nano /var/www/mythoslane/.env
```

Dán nội dung sau vào:
```env
DATABASE_URL="postgresql://postgres.rrcyjjunqcbirdphcmsy:Suong1123%40017@aws-0-ap-southeast-2.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.rrcyjjunqcbirdphcmsy:Suong1123%40017@aws-0-ap-southeast-2.pooler.supabase.com:5432/postgres"
NEXT_PUBLIC_SITE_URL="https://www.mythoslane.com"
UPLOAD_DIR="/var/www/mythoslane/uploads"
```
Nhấn `Ctrl + O` $\rightarrow$ `Enter` để lưu, sau đó `Ctrl + X` để thoát.

---

## 4. Cài thư viện & Tách toàn bộ ảnh Base64 ra ổ cứng VPS

```bash
cd /var/www/mythoslane
npm ci
npx prisma generate

# Tách toàn bộ 104 ảnh Base64 từ Database Supabase ra thành file ảnh thật trong /var/www/mythoslane/uploads/
npx tsx scripts/migrate-base64-images.ts
```

> Sau bước này, dung lượng Database giảm đi hơn **22 MB** và mỗi trang HTML nhẹ hơn **70 lần**! Từ giờ trở đi, mọi ảnh upload mới trong trang Admin sẽ tự động lưu thành file vào `/var/www/mythoslane/uploads/` và không bao giờ lưu Base64 vào Database nữa.

---

## 5. Build và khởi chạy website với PM2

```bash
cd /var/www/mythoslane
npm run build
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Kiểm tra website đã chạy chưa:
```bash
pm2 status
curl -I http://127.0.0.1:3000
```

---

## 6. Trỏ tên miền trên PA Việt Nam về VPS

Vào trang quản lý DNS trên **PA Việt Nam**:
1. Sửa bản ghi **`@` (Loại `A`)**: đổi Giá trị thành **`<IP_VPS_CUA_BAN>`**
2. Xóa bản ghi `www` (Loại `CNAME` trỏ Vercel cũ), thêm mới bản ghi **`www` (Loại `A`)** trỏ về **`<IP_VPS_CUA_BAN>`**
3. Bấm **Lưu cấu hình**.

---

## 7. Cấp chứng chỉ SSL HTTPS miễn phí (Let's Encrypt)

Sau khi trỏ DNS khoảng 2–5 phút, chạy 1 lệnh duy nhất trên VPS:
```bash
certbot --nginx -d mythoslane.com -d www.mythoslane.com
```
Certbot sẽ tự động cài HTTPS và tự gia hạn vĩnh viễn!

---

## 8. Lệnh cập nhật code mỗi khi có thay đổi mới sau này

```bash
cd /var/www/mythoslane
git pull origin main
npm ci
npm run build
pm2 restart mythoslane
```
