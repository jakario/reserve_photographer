# Project Context for AI Agents (Antigravity)

เอกสารนี้สรุปบริบท สถาปัตยกรรม และข้อตกลงของโปรเจกต์ **ระบบจองคิวช่างภาพ อุปกรณ์ & ห้องสตูดิโอ (`reserve_photographer`)** เพื่อให้ AI Agent ที่เปิดโปรเจกต์นี้บนเครื่องอื่นเข้าใจภาพรวมและทำงานต่อได้ทันที

## 1. Overview & Deployment
- **Origin:** โคลนและดัดแปลงมาจากระบบจองห้องประชุม (`reserver_meeting_room`)
- **Tech Stack:** Vanilla HTML5, CSS3, JavaScript (ES6+) — ไม่มี build step, ไม่มี `package.json`, ใช้ Google Fonts (`Outfit`, `Prompt`), Material Symbols Rounded, และ Firebase SDK v8.10.1 CDN (`firebase-app.js`, `firebase-auth.js`, `firebase-database.js`)
- **GitHub Repo:** `https://github.com/jakario/reserve_photographer` (default branch: `main`)
- **Vercel Project:** `reserve-photographer` (Live URL: `https://reserve-photographer.vercel.app`)
- **Ignored Files:** `.vercel` และ `.env*` อยู่ใน `.gitignore`

## 2. Authentication, Security & Database
- **Firebase Project Sharing:** แชร์ `firebaseConfig` เดียวกับระบบจองห้องประชุม (`bookings`) แต่แยก path เป็น **`photographer_bookings`**, **`photographer_admins`**, **`photographer_disabled`**, **`photographer_users`** และ **`photographer_logs`**
- **Admin User Management & Activity Log (UX แบบระบบขอหนังสือรับรอง):**
  - ผู้ใช้ที่ล็อกอินสำเร็จจะ sync โปรไฟล์ตัวเองไปที่ `photographer_users/{uid}` และตรวจ `photographer_disabled/{uid}` (หากถูกปิดใช้งานจะ signOut ทันที)
  - เฉพาะ Admin (`isAdmin === true`) จะเห็นเมนู `#nav-admin-users` (`#view-admin-users`) สำหรับเปิด `#edit-role-modal` กำหนดบทบาท (`user`/`admin`) และสถานะ (`เปิดใช้งาน`/`ปิดใช้งาน`) ให้ผู้ใช้รายอื่น (ห้ามแก้ตัวเองทั้งใน UI และ Rules) และเมนู `#nav-admin-logs` (`#view-admin-logs`) สำหรับดู/กรอง/ส่งออก CSV จาก `photographer_logs` (200 รายการล่าสุด, append-only)
- **Auth Gate (PDPA):**
  - แสดง `#auth-overlay` และซ่อน `#app-container` ไว้ก่อน จนกว่า `firebase.auth().onAuthStateChanged` จะยืนยันว่าล็อกอินแล้วและผ่านเงื่อนไขโดเมน
  - ไม่เรียก `setupDatabaseListener()` ก่อนยืนยันตัวตน
  - คอนฟิกจำกัดโดเมนอยู่ที่ `ALLOWED_EMAIL_DOMAINS = []` ด้านบนของ `app.js`
  - ใช้ `signInWithPopup(provider)` (`prompt: 'select_account'`) พร้อม fallback `signInWithRedirect(provider)` เมื่อ `auth/popup-blocked`, ตรวจ `getRedirectResult()`, และแจ้งเตือนเมื่อเปิดใน In-App Browser (LINE/Facebook WebView)
  - เมื่อ Logout จะถอด listener (`database.ref('photographer_bookings').off()`), เคลียร์ state & DOM, และลบแคชเก่า `localStorage.removeItem('photographer_bookings_data')`
- **Admin Role Check:**
  - ห้าม hardcode อีเมล Admin เป็นเงื่อนไขความปลอดภัยใน JS
  - ตรวจสอบจาก `database.ref('photographer_admins/' + uid).once('value')` ภายใต้ `try/catch` (หาก error ให้ fallback `isAdmin = false` เพื่อไม่ให้ค้างหน้า Login)
- **Permission Error Policy:**
  - หากเกิด `PERMISSION_DENIED` หรือ Auth error ทั้งตอนอ่านและตอนเขียน ให้แสดง Toast แจ้งเตือนชัดเจนและ **ห้าม** fallback ไป `localStorage`
- **Database Rules (`database.rules.json`):**
  - ห้ามล็อก `.read`/`.write` ที่ระดับ Root (`/`) และห้ามทับกฎของ Node `bookings`
  - `.write` วางที่ระดับ `$bookingId` เท่านั้น: อนุญาตเฉพาะสร้างใหม่ (`ownerUid === auth.uid && ownerEmail === auth.token.email`) และลบ (`ownerUid === auth.uid || photographer_admins[auth.uid] === true`) ไม่อนุญาตแก้ไขทับ
  - `.validate` ตรวจครบทั้งฟิลด์จำเป็นและฟิลด์ optional (`id`, `photographer`, `title`, `serviceType`, `equipment`, `bookedBy`, `phone`, `date`, `location`, `startTime`, `endTime`, `purpose`, `notes`, `ownerUid`, `ownerEmail`, `ownerName`, `createdAt`) และ `startTime < endTime`
- **XSS Protection:**
  - ทุกจุดที่ใช้ `innerHTML` / `insertAdjacentHTML` ใน `app.js` ต้องผ่าน `escapeHtml()` และ `showToast()` ต้องใช้ `textContent` เสมอ
  - ห้ามฝัง inline `onclick="..."` กับข้อมูลจากฐานข้อมูล ให้ใช้ `data-*` attribute คู่กับ Event Delegation

## 3. Domain Rules & Current Configuration
- **Booking Targets:**
  1. ทีมช่างภาพ 3 ท่าน (แสดง 3 คอลัมน์ในระนาบเดียวกันใน `#service-grid`): `ช่างภาพหนึ่ง`, `ช่างภาพสอง`, `ช่างภาพสาม`
  2. บริการอื่นๆ (`#other-services-grid`): `จองอุปกรณ์` (มีช่อง `#booking-equipment` บังคับกรอก, อนุญาตจองช่วงเวลาเดียวกันได้) และ `ห้องสตูดิโอ` (ตรวจคิวชนเวลาเหมือนช่างภาพ)
- **Date Format:** แสดงเป็น `วัน เดือน ปี` ภาษาไทยผ่าน `formatThaiDate()` ทั้งในฟอร์มจอง (`#booking-date-display`) และตารางคิวงาน
- **Schedule Table (`#schedule-tbody`):** มี 9 คอลัมน์ (วันที่, เวลา, ช่างภาพ/รายการ, ชื่องาน/กิจกรรม, บริการ, สถานที่, ผู้จอง/เบอร์ติดต่อ, สถานะ, จัดการ) รองรับตัวกรอง (`#photographer-filter-bar`), ค้นหา (`#global-search`), แบ่งหน้าละ 10 แถว, และปุ่ม **"ยกเลิกคิว"** (ผ่าน `#cancel-confirm-modal`) เฉพาะเจ้าของคิวหรือ Admin
- **Booking Record Ownership:** ทุก `newBooking` บันทึก `ownerUid`, `ownerEmail`, `ownerName`

## 4. Verification Checklist Before Push/Deploy
- ตรวจสอบ syntax ของ `app.js`: `node -c app.js`
- ตรวจสอบว่า DOM IDs ที่อ้างอิงด้วย `document.getElementById(...)` ใน `app.js` มีครบตรงกันใน `index.html`
- ตรวจสอบ JSON syntax ของ `database.rules.json`: `node -e "JSON.parse(require('fs').readFileSync('database.rules.json','utf8'))"`
- ตรวจสอบ `escapeHtml()` กับ payload XSS (เช่น `<img src=x onerror=alert(1)>`)
- ตรวจสอบความพร้อมใน Firebase Console (Google Sign-In, Authorized Domains, Merge Rules, Admin UID) ก่อน Deploy
