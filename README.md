# ระบบจองคิวช่างภาพ อุปกรณ์ & ห้องสตูดิโอ (Photographer & Studio Booking System)

ระบบจองคิวช่างภาพ จองยืมอุปกรณ์โสตทัศนูปกรณ์ และจองห้องสตูดิโอทำสื่อประชาสัมพันธ์ สำหรับหน่วยงาน **กลุ่มประชาสัมพันธ์ (โสตฯ & ช่างภาพ IT)** พัฒนาด้วย Vanilla HTML, CSS, JavaScript แบบ Static Web เชื่อมต่อ Firebase Authentication (Google Sign-In) และ Firebase Realtime Database แบบเรียลไทม์

- **Live URL (Vercel):** https://reserve-photographer.vercel.app
- **GitHub Repository:** https://github.com/jakario/reserve_photographer

---

## ฟีเจอร์หลัก (Key Features)

1. **ยืนยันตัวตนด้วย Google Sign-In & Auth Gate (PDPA Protection):**
   - บังคับเข้าสู่ระบบด้วยบัญชี Google ก่อนแสดงตารางคิวงานและข้อมูลติดต่อของผู้จอง
   - รองรับการจำกัดโดเมนอีเมลองค์กรผ่านตัวแปร `ALLOWED_EMAIL_DOMAINS` ใน `app.js` และ Firebase Rules
   - รองรับมือถือและ In-App Browser (เช่น LINE/Facebook) พร้อม fallback `signInWithRedirect` เมื่อป๊อปอัปถูกบล็อก และแจ้งแนะนำให้เปิดใน Chrome/Safari เมื่อเปิดจาก WebView

2. **ทีมช่างภาพ 3 ท่าน + จองอุปกรณ์ + ห้องสตูดิโอ:**
   - **ช่างภาพหนึ่ง** (`ภาพนิ่ง`), **ช่างภาพสอง** (`วิดีโอ`), **ช่างภาพสาม** (`ภาพนิ่งและวิดีโอ`) — จัดวาง 3 คอลัมน์ในระนาบเดียวกัน
   - **จองอุปกรณ์** (มีช่องระบุรายการอุปกรณ์ที่ต้องการยืม และอนุญาตให้จองช่วงเวลาเดียวกันได้)
   - **จองห้องสตูดิโอ ทำสื่อประชาสัมพันธ์** (ตรวจสอบคิวชนเวลาเช่นเดียวกับช่างภาพ)
   - แสดงผลวันที่จัดงานเป็น **วัน เดือน ปี (พ.ศ.)** ทั้งในฟอร์มจองและตารางคิวงาน พร้อมแถบแจ้งเตือนและ Toast แบบเรียลไทม์เมื่อมีการจองอุปกรณ์หรือห้องสตูดิโอ

3. **สิทธิ์ Admin, จัดการผู้ใช้งาน & บทบาท, และประวัติการใช้งาน (เหมือนระบบขอหนังสือรับรอง):**
   - บันทึก `ownerUid`, `ownerEmail`, `ownerName` ทุกครั้งที่จอง
   - แสดงปุ่ม **"ยกเลิกคิว"** เฉพาะเจ้าของคิว หรือผู้ดูแลระบบที่กำหนดไว้ใน Firebase node `photographer_admins/{uid}: true` (คิวเก่าที่ยังไม่มี `ownerUid` จะยกเลิกได้เฉพาะ Admin)
   - เมนู **"จัดการผู้ใช้งาน"** (`#nav-admin-users`) เฉพาะ Admin: ค้นหาผู้ใช้ ดูสถานะ (`เปิดใช้งาน` / `ปิดใช้งาน`) และกด **"กำหนดสิทธิ์"** ผ่าน Modal เพื่อเลือกบทบาท (`ผู้ใช้งาน` / `ผู้ดูแลระบบ`) และเปิด/ปิดการใช้งานบัญชีได้ (ป้องกันการปรับสิทธิ์หรือปิดใช้งานตัวเอง)
   - เมนู **"ประวัติการใช้งาน"** (`#nav-admin-logs`) เฉพาะ Admin: ตัวกรองตามชื่อผู้ใช้ เหตุการณ์ (`เข้าสู่ระบบ`, `จองคิว`, `ยกเลิกคิว`, `กำหนดสิทธิ์ผู้ใช้`) ช่วงวันที่ แบ่งหน้าอัตโนมัติ และปุ่ม **ส่งออก CSV**
   - มีหน้าต่างยืนยัน (Confirm Modal) และปิดปุ่มชั่วคราวระหว่างส่งคำสั่งลบเพื่อป้องกันการกดซ้ำ

4. **ความปลอดภัย (Firebase Security Rules + Stored XSS Protection):**
   - มีฟังก์ชัน `escapeHtml()` ป้องกัน Stored XSS ทุกจุดที่แสดงผลข้อมูลจากฐานข้อมูลและช่องค้นหา
   - ใช้ Event Delegation แทน inline `onclick` และไม่ fallback ลง `localStorage` เมื่อเกิด `PERMISSION_DENIED`
   - แยก Firebase Rules เฉพาะ `photographer_bookings` และ `photographer_admins` โดยไม่กระทบระบบจองห้องประชุมเดิม (`bookings`)

---

## คู่มือการตั้งค่าฝั่ง Firebase Console (ทีละขั้นตอน)

### ขั้นตอนที่ 1: เปิด Google Sign-In และตั้งค่า Authorized Domains
1. เปิด [Firebase Console](https://console.firebase.google.com/) และเลือกโปรเจกต์ `reserve-meeting-room-2a1af`
2. ไปที่เมนูซ้าย **Build > Authentication > Sign-in method**
3. กด **Add new provider** (หรือคลิก **Google**) -> เปิดสวิตช์ **Enable** -> เลือก Support email ของโปรเจกต์ -> กด **Save**
4. ไปที่แท็บ **Authentication > Settings > Authorized domains**
5. ตรวจสอบว่ามีโดเมนต่อไปนี้ครบถ้วน (หากยังไม่มีให้กด **Add domain**):
   - `reserve-photographer.vercel.app`
   - `localhost` (สำหรับทดสอบบนเครื่อง)
   - `reserve-meeting-room-2a1af.firebaseapp.com` (ค่าเริ่มต้นของ Firebase)

---

### ขั้นตอนที่ 2: Merge ไฟล์ `database.rules.json` เข้ากับ Rules เดิม (สำคัญมาก!)
> **คำเตือนก่อนกด Publish:** โปรเจกต์ Firebase นี้ใช้งานร่วมกับ **ระบบจองห้องประชุม (Node `bookings`)** **ห้ามตั้ง `.read` หรือ `.write` ล็อกที่ระดับ Root (`/`)** และ **ต้องตรวจสอบ Rules ปัจจุบันของ `bookings` ใน Firebase Console ก่อนกด Publish เสมอ** เพื่อไม่ให้ทับหรือปิดสิทธิ์ของระบบจองห้องประชุมเดิม

1. ไปที่ **Build > Realtime Database > Rules**
2. ตรวจสอบกฎของ Node `bookings` ที่มีอยู่เดิมในหน้า Rules ของคุณ และคงกฎ `bookings` เดิมไว้เหมือนเดิม
3. คัดลอกเฉพาะก้อน `"photographer_admins"`, `"photographer_disabled"`, `"photographer_users"`, `"photographer_logs"` และ `"photographer_bookings"` จากไฟล์ `database.rules.json` ไปวาง (Merge) ในระดับเดียวกับ `"bookings"` ภายใต้ `"rules": { ... }`
4. **(ทางเลือก) หากต้องการจำกัดโดเมนอีเมลฝั่ง Server Rules ด้วย:**
   - ตั้งค่า `ALLOWED_EMAIL_DOMAINS = ['dot.go.th']` ใน `app.js` (เปลี่ยนเป็นโดเมนจริงของหน่วยงาน)
   - ปรับเงื่อนไข `.read` และ `.write` ใน `photographer_bookings` โดยเพิ่มการตรวจโดเมนต่อจาก `auth.token.email_verified == true` เช่น:
     ```json
     ".read": "auth != null && auth.token.email_verified == true && auth.token.email.matches(/.*@dot\\.go\\.th$/i)"
     ```
     และใน `$bookingId/.write`:
     ```json
     ".write": "(auth != null && auth.token.email_verified == true && auth.token.email.matches(/.*@dot\\.go\\.th$/i)) && ((!data.exists() && newData.exists() && newData.child('ownerUid').val() === auth.uid && newData.child('ownerEmail').val() === auth.token.email) || (data.exists() && !newData.exists() && (data.child('ownerUid').val() === auth.uid || root.child('photographer_admins').child(auth.uid).val() === true)))"
     ```
5. ตรวจสอบความถูกต้องใน Rules Playground แล้วกด **Publish**

---

### ขั้นตอนที่ 3: หา UID และเพิ่ม Admin คนแรก (`photographer_admins/{uid}: true`)
1. เปิดหน้าเว็บแล้วลองเข้าสู่ระบบด้วยบัญชี Google ที่ต้องการตั้งเป็น Admin อย่างน้อย 1 ครั้ง
2. ใน Firebase Console ไปที่ **Build > Authentication > Users**
3. ค้นหาอีเมลของ Admin แล้วคัดลอกค่าในคอลัมน์ **User UID**
4. ไปที่ **Build > Realtime Database > Data**
5. ชี้ที่ Root ของฐานข้อมูล กดปุ่ม **`+` (Add child)**:
   - Name: `photographer_admins`
   - กด **`+`** เพิ่มลูกภายใต้ `photographer_admins`:
     - Name: `<วาง User UID ที่คัดลอกมา>`
     - Value: `true` (พิมพ์เป็น boolean `true` ไม่ต้องใส่เครื่องหมายคำพูด)
6. กด **Add** จากนั้นรีเฟรชหน้าเว็บ ป้ายบทบาทใต้ชื่อผู้ใช้จะเปลี่ยนเป็น **`ผู้ดูแลระบบ`** และสามารถยกเลิกคิวได้ทุกรายการ (รวมถึงคิวเก่าที่ยังไม่มี `ownerUid`)

---

## โครงสร้างไฟล์ (File Structure)

- `index.html` : โครงสร้างหน้าเว็บ, Auth Gate Overlay, โปรไฟล์ผู้ใช้, ฟอร์มจองคิว, ตารางคิวงาน (9 คอลัมน์) และ Confirm Cancel Modal
- `style.css` : สไตล์ Glassmorphism, Dark/Light Theme, Auth Gate, เลย์เอาท์ช่างภาพ 3 คอลัมน์ และ Responsive
- `app.js` : ลอจิก Google Auth, Domain Check, Admin Check, จัดการคิวงาน/อุปกรณ์/สตูดิโอ, ปุ่มยกเลิกคิว และป้องกัน Stored XSS (`escapeHtml`)
- `database.rules.json` : กฎความปลอดภัย Firebase Realtime Database แยกเฉพาะ `photographer_admins` และ `photographer_bookings`
- `S__237256707.jpg` : รูปโปรไฟล์เริ่มต้น (Fallback Avatar)
- `AGENTS.md` : คู่มือบริบทโปรเจกต์สำหรับ AI Agent (Antigravity)

---

## การย้ายไปพัฒนาบนเครื่องอื่น

1. โคลนโปรเจกต์จาก GitHub:
   ```bash
   git clone https://github.com/jakario/reserve_photographer.git
   cd reserve_photographer
   ```
2. โปรเจกต์นี้เป็น Static Web (ไม่มี `package.json` หรือขั้นตอน Build) สามารถเปิดผ่าน Live Server บน `http://localhost:...` เพื่อทดสอบ Google Sign-In (อย่าเปิดแบบ `file://` เพราะ Google OAuth ไม่รองรับ)
3. หลังแก้ไขโค้ดให้ `git push origin main` หรือ deploy ผ่าน Vercel CLI (`vercel --prod`)
