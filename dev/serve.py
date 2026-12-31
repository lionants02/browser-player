"""Dev server: static files + CORS + Range support. Usage: python dev/serve.py [port]"""
import os, re, sys, math, struct, wave
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDIA = os.path.join(ROOT, 'dev', 'media')


def make_samples():
    os.makedirs(MEDIA, exist_ok=True)
    wav = os.path.join(MEDIA, 'sample.wav')
    if not os.path.exists(wav):
        with wave.open(wav, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100)
            frames = b''.join(
                struct.pack('<h', int(12000 * math.sin(2 * math.pi * (200 + 300 * (i / 44100 % 5)) * i / 44100)))
                for i in range(44100 * 20))
            w.writeframes(frames)
    m3u = os.path.join(MEDIA, 'sample.m3u')
    if not os.path.exists(m3u):
        open(m3u, 'w').write('#EXTM3U\n#EXTINF:20,Sample Tone\nsample.wav\n')


class H(SimpleHTTPRequestHandler):
    # Windows registry อาจให้ .js เป็น text/plain จึงกำหนดเอง
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.m3u': 'audio/x-mpegurl',
                      '.wav': 'audio/wav', '.css': 'text/css', '.html': 'text/html'}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Expose-Headers', 'Content-Range, Content-Length')
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        del self.headers['If-Modified-Since']  # ไม่ตอบ 304 เพื่อกัน cache เก่า
        rng = self.headers.get('Range')
        path = self.translate_path(self.path.split('?')[0])
        if rng and os.path.isfile(path):
            m = re.match(r'bytes=(\d+)-(\d*)', rng)
            size = os.path.getsize(path)
            a = int(m.group(1)); b = int(m.group(2)) if m.group(2) else size - 1
            b = min(b, size - 1)
            self.send_response(206)
            self.send_header('Content-Type', self.guess_type(path))
            self.send_header('Content-Range', f'bytes {a}-{b}/{size}')
            self.send_header('Content-Length', str(b - a + 1))
            self.end_headers()
            with open(path, 'rb') as f:
                f.seek(a)
                try: self.wfile.write(f.read(b - a + 1))
                except (BrokenPipeError, ConnectionResetError): pass
            return
        super().do_GET()


if __name__ == '__main__':
    make_samples()
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f'http://localhost:{port}')
    ThreadingHTTPServer(('', port), H).serve_forever()
