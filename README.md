# Browser Player

ตัวเล่นเพลง/วิดีโอแบบ HTML5 Static (ไม่ต้อง Build) เปิดผ่านเบราว์เซอร์ ใช้งานบน GitHub Pages ได้ทันที
รองรับ `mp3`, `flac`, `mp4`, `webm`, `wav` (ขึ้นกับ codec ที่เบราว์เซอร์รองรับ)

## วิธีใช้งาน

เปิด `index.html` ผ่าน HTTP server (GitHub Pages หรือ `python -m http.server`) — ไม่ควรเปิดด้วย `file://` เพราะ ES Module/CORS

### Query string

| พารามิเตอร์ | ความหมาย |
|---|---|
| `list=<url>` | URL ของรายการเพลง `.m3u` (ใช้ได้ 1 รายการ) |
| `file=<url>` | URL ไฟล์เดียว (ต้อง url-encode) |
| `s-spec=on` | เปิด Spectrum เป็นพื้นหลัง (ค่าเริ่มต้นปิด) |
| `s-bars=10\|20\|40\|80` | จำนวนแท่ง Spectrum (ค่าเริ่มต้น 40) |

ถ้ามีทั้ง `list=` และ `file=` จะเล่นรายการจาก `list=` ก่อน แล้วต่อด้วย `file=`

ตัวอย่าง:

```
index.html?file=https%3A%2F%2Fexample.com%2Fa.mp3&s-spec=on&s-bars=80
index.html?list=https%3A%2F%2Fexample.com%2Fplay.m3u&file=https%3A%2F%2Fexample.com%2Fb.flac
```
ตัวอย่าง URL:  
[https://lionants02.github.io/browser-player/?s-spec=on&file=https%3A%2F%2Fdn710003.ca.archive.org%2F0%2Fitems%2Fragnarok-online-music-collection%2F%255B01%255D%2520Official%2F2006.06.02%2520-%2520The%2520memory%2520of%2520RAGNAROK%2520%255BFLAC%255D%2520%257BJIDA-8759~60%257D%2FDisc%25201%2F02.%2520Theme%2520of%2520Prontera.flac](https://lionants02.github.io/browser-player/?s-spec=on&file=https%3A%2F%2Fdn710003.ca.archive.org%2F0%2Fitems%2Fragnarok-online-music-collection%2F%255B01%255D%2520Official%2F2006.06.02%2520-%2520The%2520memory%2520of%2520RAGNAROK%2520%255BFLAC%255D%2520%257BJIDA-8759~60%257D%2FDisc%25201%2F02.%2520Theme%2520of%2520Prontera.flac)

ถ้าเปิดโดยไม่มี query string จะมีช่องกรอก URL (รองรับ URL `.m3u` ด้วย) และปุ่มเลือกไฟล์ในเครื่อง

### Spectrum
- แบ่งช่วงความถี่แบบ log scale: 10/20 แท่ง ≈ 20 Hz–20 kHz, 40 แท่ง ≈ 20 Hz–22 kHz, 80 แท่ง ≈ 20 Hz–24 kHz
- สี: ล่างขาว → บนฟ้า/น้ำเงิน
- ใช้ `AudioContext` sampleRate 48000 (fallback เป็นค่าของอุปกรณ์)

## ข้อจำกัด CORS
Spectrum (Web Audio) และการอ่าน Metadata/`.m3u` ต้องการให้เซิร์ฟเวอร์ต้นทางส่ง `Access-Control-Allow-Origin`
หากไม่มี ระบบจะเล่นไฟล์ต่อได้ (ถ้าได้) แต่จะแสดงข้อความเตือนบนหน้าจอ และ Spectrum/Metadata จะใช้ไม่ได้
ให้ Metadata ดีที่สุด เซิร์ฟเวอร์ควรรองรับ `Range` request และ expose `Content-Range`

## Open-source library

| Library | License | แหล่งที่มา | ตรวจสอบเมื่อ |
|---|---|---|---|
| [music-metadata](https://github.com/Borewit/music-metadata) v13.11.0 | MIT | npm registry (`npm view music-metadata`), repo https://github.com/Borewit/music-metadata | 2026-12-31 |

โหลดผ่าน ES Module CDN `https://esm.sh/music-metadata@13.11.0` (pin เวอร์ชัน) ขณะรันเท่านั้น ไม่มีการ vendor ไฟล์

## โครงสร้าง
ดู [Diagram.md](Diagram.md) และ [AGENTS.md](AGENTS.md)

## Dev
`python dev/serve.py` เปิด server ทดสอบที่ http://localhost:8000 (เปิด CORS ให้ และมีไฟล์ตัวอย่างใน `dev/media/`)
