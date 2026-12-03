# Project Context for AI Agents (Antigravity)

เอกสารนี้สรุปบริบท สถาปัตยกรรม และข้อตกลงของโปรเจกต์ **ระบบจองคิวช่างภาพ (Photographer Booking System)** เพื่อให้ AI Agent ที่เปิดโปรเจกต์นี้บนเครื่องอื่นเข้าใจภาพรวมและทำงานต่อได้ทันที

## 1. Overview & Deployment
- **Origin:** โคลนและดัดแปลงมาจากระบบจองห้องประชุม (`reserver_meeting_room`)
- **Tech Stack:** Vanilla HTML5, CSS3, JavaScript (ES6+) — ไม่มี build step, ไม่มี `package.json`, ใช้ Google Fonts (`Outfit`, `Prompt`), Material Symbols Rounded, และ Firebase SDK v8.10.1 (CDN)
- **GitHub Repo:** `https://github.com/jakario/reserve_photographer` (default branch: `main`)
- **Vercel Project:** `reserve-photographer` (Live URL: `https://reserve-photographer.vercel.app`)
- **Ignored Files:** `.vercel` อยู่ใน `.gitignore` (เครื่องใหม่ให้รัน `vercel link --project reserve-photographer --yes` หลัง `vercel login`)

## 2. Database & State
- **Firebase Realtime Database:** ใช้ `firebaseConfig` เดียวกับระบบเดิมใน `app.js` แต่แยก path เป็น **`photographer_bookings`** เพื่อไม่ให้ชนกับข้อมูลห้องประชุม (`bookings`)
- **Offline Fallback:** หากอ่าน/เขียน Firebase ไม่สำเร็จ จะ fallback ไปใช้ `localStorage` key `photographer_bookings_data`
- **Theme Persistence:** เก็บค่า `light` / `dark` ไว้ใน `localStorage` key `theme`

## 3. Domain Rules & Current Configuration
- **Sidebar Profile (`index.html`):** แสดงชื่อ `กลุ่มประชาสัมพันธ์` และบทบาท `โสตฯ & ช่างภาพ IT` (ใช้รูป `S__237256707.jpg`)
- **Photographers (`app.js` -> `photographers` array):** มีช่างภาพ 3 ท่าน ได้แก่:
  1. `ช่างภาพหนึ่ง` (`หนึ่ง`) — ความถนัด: `ภาพนิ่ง (Photo)`
  2. `ช่างภาพสอง` (`สอง`) — ความถนัด: `วิดีโอ (Video)`
  3. `ช่างภาพสาม` (`สาม`) — ความถนัด: `ภาพนิ่งและวิดีโอ (Photo & Video)`
- **Overlap Validation:** ตรวจสอบการจองชนกัน **แยกตามรายบุคคล** (`bPhotographer === photographer && b.date === date && startTime < b.endTime && endTime > b.startTime`) ช่างภาพคนละคนสามารถรับงานในวันและเวลาเดียวกันได้
- **Schedule Table (`#schedule-tbody`):** มี 8 คอลัมน์ (วันที่, เวลา, ช่างภาพ, ชื่องาน/กิจกรรม, บริการ, สถานที่, ผู้จอง/เบอร์ติดต่อ, สถานะ) รองรับตัวกรองรายคน (`#photographer-filter-bar`), ค้นหา (`#global-search`), และแบ่งหน้าละ 10 แถว

## 4. Verification Checklist Before Push/Deploy
- ตรวจสอบ syntax ของ `app.js`: `node -c app.js`
- ตรวจสอบว่า DOM IDs ที่อ้างอิงด้วย `document.getElementById(...)` ใน `app.js` มีครบตรงกันใน `index.html`
- หลังแก้ไขโค้ดให้ `git add`, `git commit`, `git push origin main` และรัน `vercel --prod` เพื่ออัปเดตหน้าเว็บจริง
