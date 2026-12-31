import { loadM3U, fileNameOf, extOf, parseM3U } from './playlist.js';
import { readMetadata } from './metadata.js';
import { Spectrum } from './spectrum.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

const state = { tracks: [], index: -1, media: null, corsOk: false, token: 0 };
const spectrum = new Spectrum($('spectrum'));
const warns = new Map();

function warn(key, msg) {
  if (msg) warns.set(key, msg); else warns.delete(key);
  const box = $('warn');
  box.hidden = warns.size === 0;
  box.textContent = [...warns.values()].join(' | ');
}

const fmtTime = (s) => {
  if (!isFinite(s)) return '0:00';
  s = Math.floor(s);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// ---------- playlist ----------
function addTracks(list) {
  state.tracks.push(...list);
  renderList();
}

function renderList() {
  const ol = $('playlist');
  ol.innerHTML = '';
  state.tracks.forEach((t, i) => {
    const li = document.createElement('li');
    li.textContent = t.title || t.name;
    li.className = i === state.index ? 'cur' : '';
    li.onclick = () => play(i);
    ol.appendChild(li);
  });
}

function trackFromUrl(url, title = null) {
  return { url, title, name: fileNameOf(url), local: false };
}

async function addUrl(url, replaceM3u = false) {
  const ext = extOf(fileNameOf(url));
  if (ext === 'm3u' || ext === 'm3u8') {
    try {
      const items = await loadM3U(url);
      addTracks(items.map((i) => trackFromUrl(i.url, i.title)));
    } catch (e) {
      warn('list', corsHint(e, 'โหลดรายการ ' + url));
    }
  } else {
    addTracks([trackFromUrl(url)]);
  }
}

function corsHint(e, what) {
  return `${what} ไม่สำเร็จ (${e.message}) — อาจติดข้อจำกัด CORS (Access-Control-Allow-Origin) ของเซิร์ฟเวอร์ต้นทาง`;
}

// ---------- media ----------
function newMedia(track, withCors) {
  const old = state.media;
  if (old) { old.pause(); old.removeAttribute('src'); old.load(); old.remove(); }
  const m = document.createElement('video');
  m.playsInline = true;
  m.preload = 'auto';
  if (withCors && !track.local) m.crossOrigin = 'anonymous';
  m.volume = +$('vol').value;
  m.addEventListener('timeupdate', onTime);
  m.addEventListener('durationchange', onTime);
  m.addEventListener('play', () => ($('play').textContent = '⏸'));
  m.addEventListener('pause', () => ($('play').textContent = '▶'));
  m.addEventListener('ended', () => next());
  m.addEventListener('loadedmetadata', () => {
    $('video-box').hidden = !(m.videoWidth > 0);
  });
  $('video-box').replaceChildren(m);
  $('video-box').hidden = true;
  state.media = m;
  m.src = track.url;
  return m;
}

function onTime() {
  const m = state.media;
  if (!m) return;
  $('time').textContent = `${fmtTime(m.currentTime)} / ${fmtTime(m.duration)}`;
  if (m.duration) $('seek').value = (m.currentTime / m.duration) * 1000;
}

function tryAttachSpectrum() {
  const m = state.media;
  if (!spectrum.enabled || !m) return;
  if (!state.corsOk) {
    warn('spec', 'Spectrum ใช้ไม่ได้: เซิร์ฟเวอร์ต้นทางไม่อนุญาต CORS (Access-Control-Allow-Origin)');
    return;
  }
  warn('spec', null);
  if (m._attached) return;
  try { spectrum.attach(m); m._attached = true; } catch (e) { warn('spec', 'Spectrum error: ' + e.message); }
}

async function play(i) {
  if (i < 0 || i >= state.tracks.length) return;
  const token = ++state.token;
  state.index = i;
  const t = state.tracks[i];
  renderList();
  warn('cors', null);
  warn('err', null);
  showInfo(t, null);
  readInfo(t, token);

  state.corsOk = !t.local;
  let m = newMedia(t, true);
  let retried = t.local;
  m.addEventListener('error', function onErr() {
    if (token !== state.token) return;
    if (!retried) {
      retried = true;
      state.corsOk = false;
      warn('cors', 'ติดข้อจำกัด CORS (Access-Control-Allow-Origin) ของไฟล์นี้ — เล่นได้แต่ Spectrum ใช้ไม่ได้ และ Metadata อาจไม่ครบ');
      m = newMedia(t, false);
      m.addEventListener('error', () => token === state.token && warn('err', 'เล่นไฟล์ไม่ได้: ' + t.name), { once: true });
      startPlay(m, token);
    } else {
      warn('err', 'เล่นไฟล์ไม่ได้: ' + t.name);
    }
  }, { once: true });
  m.addEventListener('loadeddata', () => token === state.token && tryAttachSpectrum(), { once: true });
  startPlay(m, token);
}

function startPlay(m, token) {
  spectrum.resume();
  m.play().catch((e) => {
    if (token === state.token && e.name === 'NotAllowedError') warn('auto', 'เบราว์เซอร์บล็อก autoplay — กดปุ่ม Play');
  });
}

function next() { if (state.index + 1 < state.tracks.length) play(state.index + 1); }
function prev() { if (state.index > 0) play(state.index - 1); }

// ---------- info ----------
function showInfo(t, md) {
  $('title').textContent = t.name;
  const parts = [];
  const ext = extOf(t.name);
  if (md?.title) parts.push(md.artist ? `${md.artist} - ${md.title}` : md.title);
  parts.push('Type: ' + (ext ? ext.toUpperCase() : '?') + (md?.container ? ` (${md.container}${md.codec ? ' / ' + md.codec : ''})` : ''));
  let kbps = md?.bitrate;
  if (!kbps && md?.total && md?.duration) kbps = Math.round((md.total * 8) / md.duration / 1000);
  if (kbps) parts.push(kbps + ' kbps');
  if (md?.sampleRate) parts.push(md.sampleRate + ' Hz');
  $('meta').textContent = parts.join(' | ');
  $('url').textContent = t.local ? '(local file)' : t.url;
}

async function readInfo(t, token) {
  try {
    const md = await readMetadata(t.file || t.url);
    if (token === state.token) {
      if (!md.duration && state.media?.duration) md.duration = state.media.duration;
      showInfo(t, md);
    }
  } catch (e) {
    if (token === state.token && !t.local) warn('meta', 'อ่าน Metadata ไม่ได้ (' + e.message + ') — อาจติด CORS หรือเซิร์ฟเวอร์ไม่รองรับ Range');
  }
}

// ---------- UI ----------
$('play').onclick = () => {
  const m = state.media;
  if (!m) { if (state.tracks.length) play(Math.max(0, state.index)); return; }
  spectrum.resume();
  m.paused ? m.play() : m.pause();
};
$('prev').onclick = prev;
$('next').onclick = next;
$('seek').oninput = (e) => {
  const m = state.media;
  if (m && m.duration) m.currentTime = (e.target.value / 1000) * m.duration;
};
$('vol').oninput = (e) => { if (state.media) state.media.volume = +e.target.value; };

$('spec-on').onchange = (e) => {
  spectrum.setEnabled(e.target.checked);
  if (e.target.checked) tryAttachSpectrum(); else warn('spec', null);
};
$('spec-bars').onchange = (e) => spectrum.setBars(+e.target.value);

$('add-btn').onclick = async () => {
  const v = $('add-url').value.trim();
  if (!v) return;
  const first = state.tracks.length === 0;
  await addUrl(v);
  $('add-url').value = '';
  if (first && state.tracks.length) play(0);
};
$('add-url').onkeydown = (e) => { if (e.key === 'Enter') $('add-btn').click(); };

$('add-file').onchange = async (e) => {
  const first = state.tracks.length === 0;
  for (const f of e.target.files) {
    if (extOf(f.name) === 'm3u') {
      addTracks(parseM3U(await f.text(), location.href).map((i) => trackFromUrl(i.url, i.title)));
    } else {
      addTracks([{ url: URL.createObjectURL(f), file: f, name: f.name, title: null, local: true }]);
    }
  }
  e.target.value = '';
  if (first && state.tracks.length) play(0);
};

// ---------- init จาก query string ----------
(async function init() {
  const bars = params.get('s-bars');
  if (['10', '20', '40', '80'].includes(bars)) $('spec-bars').value = bars;
  spectrum.setBars(+$('spec-bars').value);
  if ((params.get('s-spec') || '').toLowerCase() === 'on') {
    $('spec-on').checked = true;
    spectrum.setEnabled(true);
  }
  const list = params.get('list');
  const file = params.get('file');
  if (list) await addUrl(list);   // list= มาก่อน
  if (file) await addUrl(file);   // แล้วเพิ่ม file=
  if (state.tracks.length) play(0);
})();
