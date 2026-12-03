# ระบบจองคิวช่างภาพ & สื่อประชาสัมพันธ์ (Photographer Booking System)

ระบบจองคิวช่างภาพอัจฉริยะสำหรับหน่วยงาน **กลุ่มประชาสัมพันธ์ (โสตฯ & ช่างภาพ IT)** พัฒนาด้วย HTML, CSS, JavaScript แบบ Static Web เชื่อมต่อ Firebase Realtime Database แบบเรียลไทม์

- 🌐 **Live URL (Vercel):** https://reserve-photographer.vercel.app
- 🐙 **GitHub Repository:** https://github.com/jakario/reserve_photographer

---

## 🌟 ฟีเจอร์หลัก (Key Features)

1. **ทีมช่างภาพ 3 ท่าน (Photographers):**
   - 📸 **ช่างภาพหนึ่ง (หนึ่ง):** ผู้เชี่ยวชาญภาพนิ่ง & พิธีการ (`ภาพนิ่ง (Photo)`)
   - 🎥 **ช่างภาพสอง (สอง):** ผู้เชี่ยวชาญวิดีโอ & คอนเทนต์ (`วิดีโอ (Video)`)
   - 🎬 **ช่างภาพสาม (สาม):** ผู้เชี่ยวชาญสตูดิโอ & ครบวงจร (`ภาพนิ่งและวิดีโอ (Photo & Video)`)
   - แสดงสถานะความว่างของแต่ละท่านในวันปัจจุบันแบบเรียลไทม์ (`ว่างพร้อมรับงาน` / `ติดคิวงานวันนี้`)

2. **ระบบป้องกันการจองซ้ำซ้อนแยกรายบุคคล (Per-Photographer Overlap Check):**
   - ตรวจสอบวันและช่วงเวลาที่จอง (`startTime` - `endTime`) แยกตามช่างภาพแต่ละคน
   - หากช่างภาพท่านหนึ่งติดคิวในช่วงเวลาดังกล่าว ยังสามารถจองช่างภาพท่านอื่นที่ว่างอยู่ได้

3. **ตารางคิวงาน & ปฏิทิน (Schedule Table & Mini Calendar):**
   - ตัวกรองดูคิวงานแยกตามช่างภาพ (`ทั้งหมด`, `ช่างภาพหนึ่ง`, `ช่างภาพสอง`, `ช่างภาพสาม`)
   - ช่องค้นหาด่วน (Search) ค้นหาจากชื่องาน ช่างภาพ ผู้จอง สถานที่ ประเภทบริการ หรือเบอร์ติดต่อ
   - แบ่งหน้าตารางอัตโนมัติ (10 รายการต่อหน้า) พร้อมปฏิทิน Mini Calendar แถบข้าง

4. **ฐานข้อมูลเรียลไทม์ & โหมดออฟไลน์ (Firebase + LocalStorage Fallback):**
   - เชื่อมต่อ Firebase Realtime Database ผ่าน node `photographer_bookings`
   - มีระบบ Fallback บันทึกลง `localStorage` (`photographer_bookings_data`) อัตโนมัติหากไม่สามารถเชื่อมต่อ Firebase ได้

5. **รองรับ Dark Mode / Light Mode & Responsive Design:**
   - สลับธีมสว่าง/มืดได้จากปุ่มมุมขวาบน โดยบันทึกค่าไว้ใน `localStorage`

---

## 📁 โครงสร้างไฟล์ (File Structure)

- `index.html` : โครงสร้างหน้าเว็บ ฟอร์มจองคิว ตารางคิวงาน และแถบตัวกรองช่างภาพ
- `style.css` : สไตล์การตกแต่ง ดีไซน์ Glassmorphism, Dark/Light Theme และ Responsive
- `app.js` : ลอจิกหลัก ข้อมูลช่างภาพ 3 ท่าน การเชื่อมต่อ Firebase และระบบตรวจสอบคิวซ้ำซ้อน
- `S__237256707.jpg` : รูปโปรไฟล์ทีมงานในแถบด้านข้าง
- `AGENTS.md` : คู่มือบริบทโปรเจกต์สำหรับ AI Agent (Antigravity) เมื่อย้ายไปพัฒนาบนเครื่องอื่น

---

## 💻 การย้ายไปพัฒนาบนเครื่องอื่น

1. โคลนโปรเจกต์จาก GitHub:
   ```bash
   git clone https://github.com/jakario/reserve_photographer.git
   cd reserve_photographer
   ```
2. โปรเจกต์นี้เป็น Static Web (ไม่มี `package.json` หรือขั้นตอน Build) สามารถเปิด `index.html` หรือรันผ่าน Live Server เพื่อทดสอบได้ทันที
3. หากต้องการ Deploy ขึ้น Vercel จากเครื่องใหม่:
   ```bash
   vercel login
   vercel link --project reserve-photographer --yes
   vercel --prod
   ```
