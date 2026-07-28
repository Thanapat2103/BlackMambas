# 🚀 GANG LEDGER - Deployment & Database Realtime Guide

คู่มือการติดตั้ง ใช้งานแอปดู Database แบบ Realtime และการ Deploy ระบบ GANG LEDGER (Go Backend + Next.js Frontend) ขึ้น Production

---

## 1. 🗄️ แอปสำหรับเปิดดู Database แบบ Realtime (Realtime Database Viewers)

ในการติดตามข้อมูลในฐานข้อมูล SQLite (`gang_ledger.db`) แบบ Realtime โดยไม่ทำให้เกิดปัญหาไฟล์ล็อก (`SQLITE_BUSY`) แนะนำแอปพลิเคชันดังนี้:

### 1️⃣ TablePlus (แนะนำที่สุด ⭐)
- **จุดเด่น**: UI สวยงาม รองรับระบบ Auto-Refresh (กดรีเฟรชข้อมูลให้อัตโนมัติทุกๆ N วินาที) ทำงานรวดเร็ว และมีระบบจัดการ Read-Only Lock ที่ปลอดภัย
- **ดาวน์โหลด**: [tableplus.com](https://tableplus.com/)
- **วิธีตั้งค่า**:
  1. เปิดโปรแกรมเลือก **Create a new connection...** -> เลือก **SQLite**
  2. เลือกไฟล์ `gang_ledger.db` ในโฟลเดอร์ `backend/`
  3. เปิดฟีเจอร์ **Auto Refresh** หรือกด `Cmd + R` / `Ctrl + R` เพื่อดูข้อมูลอัปเดตสดๆ

### 2️⃣ Beekeeper Studio (Open Source & Modern UI)
- **จุดเด่น**: โปรแกรมจัดการ DB หน้าตาสุดล้ำ เหมาะกับสายพัฒนา มีแท็บแยกตารางและโหมดดูข้อมูลสด
- **ดาวน์โหลด**: [beekeeperstudio.io](https://beekeeperstudio.io/)

### 3️⃣ VS Code / Antigravity IDE Extension (`SQLite Viewer`)
- **จุดเด่น**: สะดวกที่สุด ไม่ต้องโหลดโปรแกรมแยก สามารถคลิกขวาที่ไฟล์ `gang_ledger.db` ใน IDE แล้วเลือก **Open with SQLite Viewer** ได้ทันที

---

## 2. 🌐 วิธีการ Deploy ระบบขึ้นใช้งานจริง (Production Deployment)

ระบบประกอบด้วย 2 ส่วน:
1. **Backend**: Go (Gin + GORM + WebSockets)
2. **Frontend**: Next.js 15 (React App)

---

### 📦 วิธีที่ 1: Deploy บน Cloud VPS (Ubuntu 22.04 LTS - แนะนำสำหรับเซิร์ฟเวอร์ FiveM)

#### ขั้นตอนที่ 1: เตรียม Server & ติดตั้งโปรแกรมที่จำเป็น
```bash
# อัปเดตแพ็กเกจใน Ubuntu
sudo apt update && sudo apt upgrade -y

# ติดตั้ง Node.js 20, Go, Git และ PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs golang git nginx

# ติดตั้ง PM2 สำหรับคุม Process
sudo npm install -y -g pm2
```

#### ขั้นตอนที่ 2: Deploy Go Backend
```bash
# ย้ายเข้าโฟลเดอร์ Backend
cd /var/www/crewledger/backend

# รัน Build Go Binary สำหรับ Linux
go build -o gang-ledger-server ./cmd/server

# สั่งรัน Backend ด้วย PM2
pm2 start ./gang-ledger-server --name "gang-backend"

# บันทึกสถานะ PM2 ให้รันอัตโนมัติเมื่อเปิดเครื่อง
pm2 save
pm2 startup
```

#### ขั้นตอนที่ 3: Deploy Next.js Frontend
```bash
# ย้ายเข้าโฟลเดอร์ Frontend
cd /var/www/crewledger/frontend

# ติดตั้ง Dependencies และสั่ง Build Production
npm install
npm run build

# สั่งรัน Frontend ด้วย PM2 (พอร์ต 3000)
pm2 start npm --name "gang-frontend" -- start

# บันทึกสถานะ PM2
pm2 save
```

#### ขั้นตอนที่ 4: ตั้งค่า Nginx Reverse Proxy & SSL (HTTPS)
สร้างไฟล์คอนฟิก Nginx `/etc/nginx/sites-available/gangledger`:
```nginx
server {
    server_name yourdomain.com; # ใส่โดเมนของคุณ

    # Frontend (Next.js)
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API & WebSockets
    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }

    location /ws {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

เปิดใช้งาน Nginx site และทำ SSL ฟรีด้วย Certbot:
```bash
sudo ln -s /etc/nginx/sites-available/gangledger /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# ติดตั้ง Certbot และเปิดใช้งาน HTTPS
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

### 🐳 วิธีที่ 2: Deploy ด้วย Docker Compose (รันพริบตาเดียว 1-Click Deploy)

สร้างไฟล์ `docker-compose.yml` ที่ Workspace Root:
```yaml
version: '3.8'

services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8080:8080"
    volumes:
      - db_data:/app/data
    restart: always

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://yourdomain.com/api/v1
    restart: always

volumes:
  db_data:
```

สั่งรัน Docker:
```bash
docker-compose up -d --build
```
