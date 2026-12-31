# AGENTS.md

คู่มือสำหรับ AI ที่ทำงานกับโปรเจกต์นี้

- โปรเจกต์: Static HTML5 media player (GitHub Pages) — **ห้ามเพิ่ม build step / bundler / npm dependency**
- Requirement: `requirement/requirement1.md` (ต้องอ่านก่อนแก้ไข และปรับให้สอดคล้อง)
- ภาษา: Vanilla JS (ES Modules) ใน `js/`

## ไฟล์
- `index.html`, `style.css` — UI แบบง่าย ไม่เน้นสวย
- `js/main.js` — query string, playlist state, การเล่น, UI, การแจ้งเตือน CORS
- `js/playlist.js` — parse `.m3u`, ชื่อไฟล์/นามสกุลจาก URL
- `js/metadata.js` — ดึง Metadata ด้วย `music-metadata` (อ่านเฉพาะหัวไฟล์ด้วย Range)
- `js/spectrum.js` — Spectrum canvas (AnalyserNode, log bands)
- `dev/serve.py` — server ทดสอบ (CORS เปิด) ไม่ใช่ส่วนของ production

## กฎสำคัญ
1. `list=` มาก่อน แล้วค่อย `file=`; แต่ละอันรับได้ 1 ค่า
2. library ต้องเป็น open-source และบันทึก License/แหล่งที่มา/วันที่ตรวจใน `README.md`
3. `createMediaElementSource` กับไฟล์ที่ไม่ผ่าน CORS ทำให้เสียงเงียบ — จึงสร้าง media element ใหม่ทุกแทร็ก และเชื่อม Spectrum เฉพาะเมื่อโหลดแบบ `crossOrigin=anonymous` สำเร็จ
4. เมื่อติด CORS ต้องแสดงข้อความเตือน (`warn()` ใน main.js)
5. อัปเดต `README.md` และ `Diagram.md` เมื่อโครงสร้าง/ไลบรารีเปลี่ยน
6. ทดสอบด้วย `python dev/serve.py` + เบราว์เซอร์
