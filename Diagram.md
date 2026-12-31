# Diagram

## โครงสร้างและ Library

```mermaid
flowchart TD
  HTML["index.html + style.css"] --> MAIN["js/main.js"]
  MAIN --> PL["js/playlist.js (parse .m3u)"]
  MAIN --> MD["js/metadata.js"]
  MAIN --> SP["js/spectrum.js"]
  MD -->|"ESM import (MIT)"| MM["music-metadata 13.11.0 (esm.sh)"]
  SP --> WA["Web Audio API: AudioContext / AnalyserNode"]
  MAIN --> EL["HTMLMediaElement (video tag)"]
  EL --> WA
  WA --> CV["canvas พื้นหลัง"]
```

## ลำดับการทำงาน

```mermaid
sequenceDiagram
  participant U as User/URL
  participant M as main.js
  participant P as playlist.js
  participant E as media element
  participant D as metadata.js
  U->>M: ?list=&file=&s-spec=&s-bars=
  M->>P: loadM3U(list)
  P-->>M: tracks
  M->>M: append file=
  M->>E: src + crossOrigin=anonymous
  alt error (CORS)
    M->>E: retry without crossOrigin
    M-->>U: แสดงคำเตือน CORS (ไม่มี Spectrum)
  else OK
    M->>E: attach Spectrum (AnalyserNode)
  end
  M->>D: readMetadata (Range head)
  D-->>M: kbps, Hz, codec
```
