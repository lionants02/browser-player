// ดึง Metadata ด้วย music-metadata (MIT) โหลดผ่าน ESM CDN แบบ pin เวอร์ชัน
const MM_URL = 'https://esm.sh/music-metadata@13.11.0';
const HEAD_BYTES = 512 * 1024;
let mmPromise = null;
const loadMM = () => (mmPromise ??= import(MM_URL));

async function fetchHead(url) {
  const ctrl = new AbortController();
  const res = await fetch(url, { headers: { Range: `bytes=0-${HEAD_BYTES - 1}` }, signal: ctrl.signal });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  let total = null;
  const cr = /\/(\d+)$/.exec(res.headers.get('Content-Range') || '');
  if (cr) total = +cr[1];
  else if (res.status === 200) total = +res.headers.get('Content-Length') || null;
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  while (got < HEAD_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
  }
  ctrl.abort();
  if (!total) { // Content-Range ไม่ถูก expose ผ่าน CORS → ลอง HEAD (Content-Length เป็น CORS-safelisted)
    try {
      const h = await fetch(url, { method: 'HEAD' });
      total = +h.headers.get('Content-Length') || null;
    } catch { /* ignore */ }
  }
  return { blob: new Blob(chunks, { type: res.headers.get('Content-Type') || '' }), total };
}

// คืน {title, artist, codec, container, bitrate(kbps), sampleRate(Hz), duration, total}
export async function readMetadata(source) {
  const mm = await loadMM();
  let blob, total = null;
  if (source instanceof Blob) { blob = source; total = source.size; }
  else ({ blob, total } = await fetchHead(source));
  const md = await mm.parseBlob(blob, { skipPostHeaders: true, duration: false });
  const f = md.format || {};
  return {
    title: md.common?.title || null,
    artist: md.common?.artist || null,
    codec: f.codec || null,
    container: f.container || null,
    // lossless: bitrate จาก music-metadata คำนวณจากขนาด blob หัวไฟล์ (ผิด) → ใช้ขนาดไฟล์จริง/duration แทน
    bitrate: f.lossless && total && f.duration
      ? Math.round((total * 8) / f.duration / 1000)
      : f.lossless ? null // คำนวณไม่ได้ → ให้ main.js ใช้ total/duration ของ media แทน
      : f.bitrate ? Math.round(f.bitrate / 1000) : null,
    sampleRate: f.sampleRate || null,
    duration: f.duration || null,
    total,
  };
}
