// อ่าน/แปลงรายการเพลง .m3u -> [{url, title}]
export function parseM3U(text, baseUrl) {
  const items = [];
  let title = null;
  for (let line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    line = line.trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      const m = /^#EXTINF:[^,]*,(.*)$/i.exec(line);
      if (m) title = m[1].trim() || null;
      continue;
    }
    try {
      items.push({ url: new URL(line, baseUrl).href, title });
    } catch { /* ข้ามบรรทัดที่ไม่ใช่ URL */ }
    title = null;
  }
  return items;
}

export async function loadM3U(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return parseM3U(await res.text(), new URL(url, location.href).href);
}

export function fileNameOf(url) {
  try {
    const u = new URL(url, location.href);
    const last = u.pathname.split('/').filter(Boolean).pop() || u.hostname;
    return decodeURIComponent(last);
  } catch { return url; }
}

export function extOf(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  return m ? m[1].toLowerCase() : '';
}
