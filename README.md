# Smart PC Builder

**Tugas Besar Kecerdasan Buatan (IFB305) — Program Studi Informatika, Institut Teknologi Nasional (Itenas)**

Smart PC Builder adalah aplikasi web untuk merencanakan konfigurasi PC berdasarkan anggaran serta kompatibilitas komponen, menggunakan **Constraint Posting (CP)** sebagai metode planning tunggal. Sistem mempersempit domain kandidat melalui constraint propagation, menjelaskan penyebab eliminasi atau konflik, dan menampilkan rencana parsial perakitan yang tervalidasi.

> **Status proyek:** fondasi frontend (F1), data layer (F2), halaman Home, Katalog, dan input Builder (F3), panel hasil CP dan penanganan konflik di Builder (F4), CP Visualizer dan replay (F5), serta halaman Ringkasan (F6) tersedia dan dapat dicoba dalam mode demo. Backend, integrasi, dan deployment belum tersedia. Tidak ada klaim bahwa CP Engine telah dijalankan.

## Daftar isi

- [Tujuan dan fitur](#tujuan-dan-fitur)
- [Metode AI](#metode-ai)
- [Teknologi](#teknologi)
- [Arsitektur](#arsitektur)
- [Struktur repository](#struktur-repository)
- [Persiapan dan menjalankan proyek](#persiapan-dan-menjalankan-proyek)
- [Kontrak API](#kontrak-api)
- [Demonstrasi](#demonstrasi)
- [Pengujian](#pengujian)
- [Pengembangan dan kontribusi](#pengembangan-dan-kontribusi)
- [Batasan](#batasan)
- [Dokumentasi](#dokumentasi)

## Tujuan dan fitur

Proyek ini dibuat untuk menunjukkan penerapan CP pada kasus nyata pemilihan komponen yang saling bergantung. Pengguna tidak harus memilih komponen secara berurutan; setiap perubahan pilihan atau anggaran memicu evaluasi baru oleh CP Engine.

### Fitur MVP (direncanakan)

- Menjelajahi katalog CPU, motherboard, RAM, GPU, PSU, storage, casing dan cooler.
- Memasukkan batas anggaran dalam rupiah dan memilih satu SKU pada tiap kategori.
- Menampilkan kandidat tersisa, alasan eliminasi, dan konflik berdasarkan C01–C13.
- Menampilkan metrik domain sebelum binding pengguna, setelah binding, dan setelah propagasi.
- CP Visualizer: graph variabel/constraint dan graph operator planning (PAD, ordering, causal link).
- Memutar ulang log perubahan domain dan rencana untuk menjelaskan proses CP.
- Menyajikan ringkasan hasil, harga final (hanya jika COMPLETE), estimasi kebutuhan PSU, dan status aturan.
- Mendukung penggantian, penghapusan, atau reset pilihan tanpa mengganti SKU eksplisit secara diam-diam.

Fitur lanjutan (Should): simpan/pulihkan draft, ekspor ringkasan, impor katalog admin. Tidak mencakup toko online, keranjang, checkout, pembayaran, atau rekomendasi AI tambahan.

### Navigasi

| Halaman | Route | Fungsi |
|---|---|---|
| Home | `/` | Pengantar dan mulai merakit |
| Builder | `/builder` | Anggaran, slot komponen, kandidat, hasil CP |
| CP Visualizer | `/visualizer` | Graph CSP, plan, trace replay dan inspector |
| Summary | `/summary` | Ringkasan build dan hasil validasi |
| Catalog | `/catalog` | Pencarian dan filter katalog |
| Not Found | `*` | Pemulihan navigasi |

Parameter frontend opsional seperti runId, tab, category, version, q dan page mengikuti frontend-spec.md. Run historis bersifat read-only dan tidak menimpa pilihan aktif pengguna.

## Metode AI

Materi kuliah CP menggunakan istilah **Constraint Posting** (planning non-linear/partial-order); **constraint propagation** adalah teknik mempersempit domain. Sesuai PRD, keduanya diterapkan dalam satu mekanisme CP, bukan dua solver atau kombinasi algoritma AI terpisah. Penamaan akademik final mengikuti materi/dosen.

### Pemodelan CSP

CSP direpresentasikan dengan variabel X, domain D dan kumpulan constraint C. Setiap variabel mewakili satu SKU dari kategori komponen berikut:

| Variabel | Kategori API |
|---|---|
| P | CPU |
| M | MB |
| R | RAM |
| G | GPU |
| U | PSU |
| S | STORAGE |
| K | CASE |
| H | COOLER |

Domain awal adalah seluruh SKU pada setiap kategori dalam snapshot katalog yang sama. Pilihan eksplisit membatasi domain; CP kemudian menyempitkan kandidat berdasarkan aturan yang diposting. Anggaran merupakan parameter global, bukan kategori kesembilan.

| ID | Aturan |
|---|---|
| C01 | Socket CPU–motherboard |
| C02 | Dukungan CPU dan BIOS |
| C03 | Tipe RAM–motherboard |
| C04 | Kapasitas dan slot RAM |
| C05 | Interface dan form factor storage–motherboard |
| C06 | Form factor motherboard–casing |
| C07 | Panjang GPU–clearance casing |
| C08 | Socket dan kapasitas cooler–CPU |
| C09 | Tinggi cooler–clearance casing |
| C10 | Form factor PSU–casing |
| C11 | Kecukupan estimasi daya PSU terhadap CPU dan GPU |
| C12 | Jenis dan jumlah konektor PSU, GPU, motherboard |
| C13 | Jumlah harga delapan komponen tidak melebihi anggaran |

C11 mengikuti formula PRD: `ceil(1.25 * (CPU.power_w + GPU.power_w + 50))`. Ini estimasi, bukan hasil pengukuran konsumsi daya fisik. C13 menggunakan harga integer IDR dan dapat memangkas kandidat berdasarkan lower bound. Tidak digunakan untuk menemukan konfigurasi termurah/terbaik.

### Alur CP

1. Backend membaca snapshot katalog dan aturan yang sesuai versinya.
2. Backend mem-posting constraint dan pilihan pengguna.
3. Propagasi mengurangi kandidat yang tidak didukung hingga stabil atau ditemukan konflik.
4. Jika domain jamak, kembalikan PARTIAL; jika kontradiksi ditemukan, kembalikan CONFLICT.
5. Jika seluruh domain singleton, verifikasi 13 aturan dan bangun/validasi plan CP sesuai PRD. Goal adalah VerifiedBuild; jika plan invalid, kembalikan PLAN_CONFLICT.
6. COMPLETE hanya jika kedelapan domain tunggal, semua aturan PASS, dan plan valid tanpa goal/ancaman terbuka.
7. Backend menyimpan hasil dan trace run. Frontend hanya menampilkan hasil, bukan memilih atau memperbaiki konfigurasi dengan algoritma lain.

PARTIAL tidak menjamin adanya solusi global. Inferred singleton tidak otomatis menjadi pilihan eksplisit pengguna. Perubahan input menghitung ulang dari katalog, bukan melanjutkan domain lama yang telah dipangkas.

## Teknologi

| Lapisan | Teknologi/rencana |
|---|---|
| Frontend | React.js + TypeScript (strict), SPA |
| Build tool | Vite |
| Styling | Tailwind CSS + CSS variables; shadcn/ui bila diperlukan |
| Ikon dan routing | Lucide React; React Router |
| State | Zustand (input/UI), TanStack Query (server state) |
| Form dan validasi | React Hook Form + Zod |
| Graph | React Flow (renderer, bukan planner) |
| Pengujian | Vitest, React Testing Library, Playwright |
| Quality tools | ESLint, Prettier, TypeScript |
| Package manager | npm; commit package-lock.json |
| Komunikasi | REST API JSON, prefix /api/v1 |
| Backend dan database | **TBD — keputusan tim backend** |
| Version control | Git dan GitHub |
| Hosting | TBD; frontend static host dan backend API dapat terpisah |

Tidak menggunakan Next.js untuk frontend yang disepakati. React.js tidak mewajibkan backend JavaScript. Contoh FastAPI/SQLite dalam PRD atau frontend-spec adalah usulan terdahulu, bukan keputusan stack tim. Node dipin di frontend/.nvmrc dan versi dependensi di frontend/package-lock.json.

## Arsitektur

```mermaid
flowchart LR
  U[Pengguna] --> UI[React SPA]
  UI --> P[ApiPort]
  P -->|http| API[REST API /api/v1]
  API --> CP[CP Engine]
  CP --> CAT[(Catalog snapshot)]
  API --> LOG[(Run dan trace storage)]
  P -->|fixture| FIX[Recorded JSON fixtures]
```

Storage pada diagram adalah batas logis, bukan pilihan DBMS atau bentuk penyimpanan. Adapter HTTP dan fixture berbagi DTO/port serta validasi runtime. Pada mode HTTP, backend adalah sumber kebenaran untuk domain, status, metrik dan rencana. Pada mode fixture, UI memakai hasil sintetis tercatat; tidak ada solver CP lokal. Render React Flow, formatting dan replay event tidak merupakan metode AI tambahan.

## Struktur repository

Usulan monorepo agar frontend dan backend dapat berkembang independen. Tree ini adalah target; folder backend belum ada dan dibuat oleh tim backend.

```text
smart-pc-builder/
├── README.md
├── AGENTS.md
├── .gitignore
├── docs/
│   ├── prd/
│   │   └── PRD_Smart_PC_Builder_IFB305.md
│   ├── design.md
│   ├── frontend-spec.md
│   └── api-contract.md
├── frontend/
│   ├── public/
│   │   ├── images/
│   │   └── fonts/
│   ├── src/
│   │   ├── app/
│   │   ├── pages/
│   │   ├── components/
│   │   │   ├── layout/            # header, footer, kerangka halaman
│   │   │   ├── ui/                # tombol, kartu, dialog, field, status
│   │   │   ├── home/
│   │   │   ├── catalog/           # kartu, detail, hasil, label kategori
│   │   │   ├── builder/           # anggaran, slot, dialog pemilihan, hasil, kandidat, constraint
│   │   │   └── visualizer/        # graph domain dan rencana, tabel, inspector, replay, log
│   │   ├── api/
│   │   │   ├── port.ts            # ApiPort, batas UI dan sumber data
│   │   │   ├── client.ts          # memilih mode dari VITE_API_*
│   │   │   ├── adapter.ts         # validasi dan mapping bersama
│   │   │   ├── httpAdapter.ts
│   │   │   ├── fixtureAdapter.ts
│   │   │   ├── schemas.ts         # schema Zod dan tipe DTO
│   │   │   ├── mappers.ts         # DTO ke model UI
│   │   │   ├── errors.ts
│   │   │   ├── queryKeys.ts
│   │   │   └── queries.ts         # opsi TanStack Query
│   │   ├── hooks/
│   │   ├── stores/
│   │   ├── types/
│   │   ├── lib/
│   │   ├── styles/
│   │   ├── mocks/
│   │   │   └── mock-data.json
│   │   └── main.tsx
│   ├── tests/                     # unit, integration, components, e2e
│   ├── .env.example
│   ├── .nvmrc
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
└── backend/                       # struktur ditentukan tim backend
```

Satu file fixture kanonik di frontend/src/mocks/mock-data.json; usulan path data/ pada dokumen lama diselaraskan saat scaffold, tanpa menduplikasi fixture. Nama file/folder implementasi mengikuti skema aktual selama batas tanggung jawab tetap terjaga. Jangan memenuhi tree dengan file kosong.

## Persiapan dan menjalankan proyek

### Prasyarat

- Git.
- Node.js 24.14.0 (frontend/.nvmrc) dan npm 11.9.0, yaitu versi yang dipakai saat scaffold diuji.
- Editor, misalnya VS Code.
- Untuk mode live: backend CP berjalan pada origin/port yang telah disepakati.

Periksa versi lokal:

```bash
git --version
node --version
npm --version
```

Belum ada URL repository final. Ganti placeholder berikut setelah repository dibuat.

```bash
git clone <URL_REPOSITORY_GITHUB>
cd smart-pc-builder
cd frontend
npm ci
```

Gunakan npm ci untuk memasang dependensi dari package-lock.json. Commit package-lock.json bersama package.json setiap kali dependensi berubah.

### Mode demo: frontend tanpa backend

Home, Katalog, dan Builder sudah memakai adapter fixture. Salin frontend/.env.example menjadi frontend/.env.local. Di Git Bash/macOS/Linux:

```bash
cp .env.example .env.local
```

Di Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Isi frontend/.env.local:

```dotenv
VITE_API_MODE=fixture
VITE_API_BASE_URL=/api/v1
VITE_API_TIMEOUT_MS=10000
```

```bash
npm run dev
```

Buka URL yang diberikan terminal Vite. Mode fixture wajib menunjukkan **MODE DEMO / DATA SINTETIS**. Input yang tidak dicakup fixture menampilkan “Skenario demo belum tersedia”, bukan menyelesaikan CSP di browser. Diagnostik injeksi hanya melalui test harness, tidak dipilih oleh input normal.

### Mode live: terhubung ke backend

1. Jalankan backend dengan instruksi yang akan disediakan tim backend.
2. Atur VITE_API_MODE=http.
3. Gunakan VITE_API_BASE_URL=/api/v1 bila dev proxy/reverse proxy same-origin sudah diatur; atau gunakan URL absolut API yang sebenarnya (mis. placeholder https://<host-backend>/api/v1).
4. Restart development server setelah mengubah env. Pastikan API dan CORS untuk origin frontend telah dikonfigurasi.
5. Bandingkan hasil CP dengan fixture dan uji kontrak.

```dotenv
VITE_API_MODE=http
VITE_API_BASE_URL=/api/v1
VITE_API_TIMEOUT_MS=10000
```

VITE_* merupakan konfigurasi publik di browser. Jangan menyimpan password, credential database, token admin, atau secret di dalamnya. Tidak ada fallback diam-diam dari HTTP yang gagal ke fixture.

### Build dan publikasi

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run preview
```

Vite menghasilkan bundle statis (umumnya dist/ setelah build); preview hanya untuk memeriksa build lokal, bukan server produksi. GitHub digunakan untuk pengelolaan source code. Bila tim memilih GitHub Pages, atur Vite base sesuai path repository dan routing SPA (mis. HashRouter jika tidak ada rewrite ke index.html; sesuaikan route/deep link sesuai host). API harus di-host terpisah atau diakses lewat reverse proxy yang mendukung backend. Atur HTTPS, CORS, dan URL produksi. Repository dan deployment belum dibuat/dijalankan oleh dokumen ini.

### Membaca hasil di Builder

Semua status, angka, dan alasan berasal dari respons API atau rekaman fixture; frontend tidak menghitung kompatibilitas.

| Label kandidat | Arti |
|---|---|
| Pilihan Anda | Dipilih langsung oleh pengguna |
| Satu kandidat tersisa | Hasil propagasi; tidak menjadi pilihan pengguna |
| Tersisa | Masih ada di domain bersama kandidat lain |
| Tereliminasi | Dihapus dari domain; alasannya diambil dari log run |
| Di luar pilihan Anda | Tersisih karena pengguna memilih SKU lain di kategori itu |
| Belum diperiksa | Data tidak cukup untuk menyimpulkan |

Kandidat tereliminasi tetap dapat dipilih setelah peringatan, dan hasilnya mengikuti pemeriksaan berikutnya. Saat input berubah atau permintaan gagal, hasil lama tampil dengan label "Hasil sebelumnya" beserta input asalnya. Batas bawah bukan total final; total final hanya tampil pada status COMPLETE.

### Membaca CP Visualizer

Buka lewat "Lihat proses CP" di panel hasil Builder, atau langsung dengan `/visualizer?runId=<id>`. Pada mode demo, rekaman `demo-r0` sampai `demo-r8` dapat dibuka langsung, misalnya `/visualizer?runId=demo-r2&tab=plan`. Membuka run lain tidak mengubah rakitan di Builder.

- **Domain dan constraint:** delapan variabel dan 13 constraint. Setiap constraint adalah satu node yang terhubung ke seluruh scope-nya; C11, C12, dan C13 berupa kotak putus-putus karena melibatkan lebih dari dua variabel.
- **Rencana parsial:** operator, ordering (garis utuh), dan causal link (garis putus-putus) persis seperti dikirim API. Pilih operator untuk melihat precondition, add, dan delete. Run PARTIAL belum memiliki operator, jadi tidak ada graph yang ditampilkan.
- **Replay:** memutar log yang sudah tercatat tanpa mengirim permintaan CP. Jika log terpotong, berurutan salah, atau tidak cocok dengan hasil run, replay dihentikan; graph menampilkan hasil akhir dan tabel log tetap dapat dibaca.
- **Keyboard:** panah menggeser graph yang sedang fokus, Tab berpindah antar-node, dan Enter membuka detail. "Tampilkan tabel" menyajikan isi yang sama, termasuk setiap link.

## Kontrak API

Base path: /api/v1. JSON snake_case, SKU string, harga dan budget integer IDR, snapshot versi katalog immutable, ID run dan aturan berversi.

| Method | Path | Prioritas |
|---|---|---|
| GET | /catalog/versions | Must |
| GET | /components | Must |
| POST | /cp/runs | Must |
| GET | /cp/runs/{id} | Must |
| GET | /cp/runs/{id}/events | Must |
| POST | /builds | Should |
| GET | /builds/{id} | Should |
| POST | /admin/catalog/import | Should |

Contoh request POST /api/v1/cp/runs:

```json
{
  "version": "demo-1",
  "budget_idr": 10000000,
  "selections": {
    "CPU": "DEMO-P2"
  },
  "revision": 1
}
```

Hasil valid secara transport dapat berstatus PARTIAL, COMPLETE, CONFLICT, PLAN_CONFLICT atau DATA_INCOMPLETE dengan HTTP 200 sesuai kontrak. ERROR merupakan state transport/UI untuk kegagalan jaringan, validasi schema, HTTP error, dan sebagainya. Jangan menyamakan HTTP 200 dengan kompatibilitas. API error memakai envelope terstruktur, misalnya 422 untuk input tidak valid dan 404 bagi versi/run yang tidak ditemukan.

Payload run lengkap, tipe, event replay, error, dan pagination dijelaskan dalam [api-contract.md](docs/api-contract.md). Kontrak v0.1.0 masih perlu persetujuan tim. Backend belum terkunci pada framework tertentu.

## Demonstrasi

Fixture kanonik: [mock-data.json](frontend/src/mocks/mock-data.json). Memuat 13 SKU sintetis dalam 8 kategori, 13 constraint, 9 skenario pencocokan input normal, 2 skenario injeksi diagnostik, 239 event visualizer, 2 contoh draft/build tersimpan, 10 fixture HTTP error dan 3 kasus transport. Bukan data pasar atau hasil eksperimen nyata.

### Skenario presentasi utama

| Langkah | Input | Expected result |
|---|---|---|
| 1 | Budget Rp10 juta, selections kosong | PARTIAL, 13 kandidat |
| 2 | Pilih DEMO-P2 (CPU AM5) | PARTIAL, 13 → 12 → 9, reduksi CP 25% |
| 3 | Tambahkan DEMO-U1 (PSU 450 W) | COMPLETE, 13 → 11 → 8, reduksi CP 27,27% |
| 4 | Lihat Summary dan Plan Graph | Total Rp9.600.000, sisa Rp400.000, estimasi PSU 294 W; goal VerifiedBuild |
| 5 | Turunkan budget ke Rp9 juta | CONFLICT C13, input tetap |
| 6 | Pulihkan budget Rp10 juta | Kembali ke skenario COMPLETE |
| 7 | Hapus CPU (PSU tetap) | PARTIAL; 12 kandidat, kandidat lama kembali |

Semua langkah dapat dijalankan dalam mode demo. Langkah 4 dibuka lewat tombol "Lihat ringkasan" di panel hasil Builder; Plan Graph dibuka dari bagian "Rencana parsial" di Ringkasan.

Ringkasan memakai run aktif, atau run tertentu lewat `/summary?runId=<id>` (misalnya `demo-r2` untuk COMPLETE dan `demo-r1` untuk PARTIAL pada mode demo). Halaman ini hanya membaca: tidak mengirim run baru dan tidak mengubah Builder. Total harga, sisa anggaran, dan judul "Konfigurasi tervalidasi" hanya tampil pada COMPLETE yang buktinya lengkap; status lain menampilkan batas bawah dan alasannya. Waktu run tidak ditampilkan karena belum ada pada kontrak API.

Skenario tambahan mencakup CPU AM5 + motherboard AM4 (konflik C01), CPU AM4, CPU AM5 + PSU 650 W, serta budget 9 juta dengan CPU AM5 tanpa PSU. Injeksi DATA_INCOMPLETE dan PLAN_CONFLICT dipanggil oleh test harness, bukan otomatis oleh input normal.

CP Visualizer menampilkan dua graph berbeda: variabel dan constraint CSP; operator dan link rencana CP. Dalam contoh COMPLETE, PrepareBoard dan PrepareCase independen. Trace replay mengikuti event yang tercatat; tidak mengklaim jumlah iterasi/durasi aktual atau membuat perubahan domain sendiri. DRR = (after_binding - remaining) / after_binding × 100%, tidak termasuk pengurangan pilihan eksplisit. Metrik engine harus diukur saat backend tersedia.

## Pengujian

Script dalam frontend/package.json:

| Command | Fungsi |
|---|---|
| npm run dev | Dev server |
| npm run typecheck | TypeScript noEmit |
| npm run lint | ESLint |
| npm run test | Vitest unit, integration, dan component (non-watch untuk CI); satu kelompok saja: `npm run test -- --project data` atau `ui` |
| npm run format | Prettier (format:check untuk memeriksa saja) |
| npm run test:e2e | Playwright pada 1280 px dan 390 px: bundle HTTP dari `dist` (port 4173) dan bundle fixture yang dibangun otomatis (port 4174). Jalankan `npm run build` dan, sekali saja, `npx playwright install chromium` lebih dulu. Hentikan `npm run preview` dan build lain karena Vite menolak proses ganda |
| npm run build | Typecheck dan production bundle |
| npm run preview | Preview bundle lokal |

Acceptance minimum: komponen dan harga tervalidasi; nilai yang dieliminasi sesuai run; 13 aturan dan plan lengkap saat COMPLETE; konflik mempertahankan pilihan; stale response tidak menimpa run terbaru; trace pagination dan replay utuh; state error/empty/loading serta mobile 390 px dan desktop 1280 px dapat digunakan. Pastikan keyboard, focus ring, kontras dan alternatif tabel graph.

CI GitHub Actions disarankan menjalankan npm ci, lint, typecheck, unit/component tests, build, dan E2E setelah test server tersedia. Benchmark p95 engine ≤ 1 detik merupakan target PRD, bukan klaim hasil uji. Waktu timeout UI 10 detik adalah kebijakan transport yang diusulkan dan berbeda dari benchmark engine.

**Status uji:** file fixture telah diperiksa secara struktural dan konsistensi data/trace saat dibuat. Pengujian frontend mencakup routing, layout, komponen UI dasar, dan data layer (seluruh fixture terhadap schema, adapter fixture, adapter HTTP terhadap server lokal tiruan, penolakan respons usang), ditambah halaman F3: pencarian, filter, dan pagination katalog; validasi anggaran; pilih, ganti, hapus, dan reset komponen; fokus dan keyboard pada dialog; serta pesan error mode HTTP ketika backend tidak ada. Pengujian F4 mencakup kelima status run, error 404/422/500/503/timeout/respons rusak, alasan eliminasi dari log, label hasil sebelumnya, jawaban yang tiba terlambat, dan navigasi ke input penyebab konflik. DATA_INCOMPLETE dan PLAN_CONFLICT diuji dengan respons rekaman. Pengujian F5 mencakup proyeksi 11 rekaman log, penolakan log rusak atau terpotong, scope 13 constraint, 15 operator dan 75 link pada plan COMPLETE, PAD lewat keyboard, kontrol replay, run historis, jawaban terlambat, serta zoom, geser, dan sesuaikan tampilan. Pengujian F6 mencakup Ringkasan untuk kelima status run, penolakan COMPLETE yang buktinya tidak lengkap, nilai N/A, detail katalog yang gagal dimuat, run 404, run historis, dan jawaban terlambat. Backend CP asli belum diuji karena belum ada.

Hasil terakhir (1 Januari 2027, Node 24.14.0, Windows): typecheck, lint, format:check, dan build lulus; Vitest 276 tes lulus; Playwright 73 lulus dan 1 dilewati (menu mobile pada ukuran desktop). Audit axe-core pada 12 kondisi Ringkasan (F6) dan 18 kondisi Visualizer (F5) di 1280 px dan 390 px tidak menemukan pelanggaran; kontras teks di dalam graph tidak dapat dinilai otomatis.

### Ukuran bundle

Halaman selain Beranda dimuat saat dibuka, dan React Flow hanya diunduh ketika graph ditampilkan.

| Berkas JS (build HTTP) | Sesudah F5 | Sesudah F6 | gzip F5 | gzip F6 |
|---|---|---|---|---|
| Awal (`index`) | 480,71 kB | 481,15 kB | 149,57 kB | 149,81 kB |
| BuilderPage | 63,98 kB | 62,27 kB | 22,58 kB | 22,14 kB |
| VisualizerPage | 29,20 kB | 22,21 kB | 9,89 kB | 7,62 kB |
| SummaryPage | placeholder | 8,06 kB | - | 3,18 kB |
| FlowCanvas (React Flow) | 248,36 kB | 248,36 kB | 85,01 kB | 85,01 kB |

BuilderPage dan VisualizerPage mengecil karena sebagian kodenya pindah ke berkas bersama yang juga dipakai Ringkasan, bukan karena kodenya berkurang. Sebelum F5 berkas awal berukuran 569,76 kB (178,78 kB gzip).

## Pengembangan dan kontribusi

### Pembagian tanggung jawab

| Tim | Tanggung jawab |
|---|---|
| Frontend | React UI, design token, validasi form/DTO, adapter, state, trace renderer, pengujian antarmuka |
| Backend | Model katalog, constraint C01–C13, CP Engine dan plan, penyimpanan run/trace, endpoint, keamanan |
| Bersama | Review API contract, fixture, pengujian silang, GitHub, dokumentasi, presentasi |

### Roadmap

- [x] PRD, spesifikasi desain, frontend dan kontrak API awal.
- [x] Data fixture sintetis, README dan instruksi agent (draft).
- [x] Inisialisasi framework, lockfile, design system dan routing.
- [x] Implementasi ApiPort, DTO/schema, adapter fixture dan HTTP (HTTP belum diuji dengan backend asli).
- [x] Home, Catalog dan input Builder beserta error recovery (diuji dalam mode fixture).
- [x] Panel hasil Builder lengkap: alasan eliminasi, hasil C01–C13, dan rincian konflik (diuji dengan fixture dan backend tiruan).
- [x] CP Visualizer dan trace replay (diuji dengan fixture dan backend tiruan).
- [x] Ringkasan (diuji dengan fixture dan backend tiruan).
- [ ] Implementasi CP Engine dan REST API oleh tim backend.
- [ ] Integrasi live dan pengujian terhadap materi/PRD.
- [ ] QA responsive/accessibility, dokumentasi eksekusi, demo/deployment.
- [ ] Fitur Should jika waktu dan scope mengizinkan.

### Workflow Git (usulan, sesuaikan kesepakatan tim)

Gunakan branch main sebagai baseline stabil. Buat branch fitur, mis. feat/frontend-builder, feat/cp-engine, fix/trace-replay, docs/api-contract. Commit kecil dan jelas, contoh:

```bash
git switch -c feat/frontend-builder
# edit source dan jalankan checks yang tersedia
git add <file-yang-diubah>
git commit -m "feat(frontend): add builder inputs"
git push -u origin feat/frontend-builder
```

Buka pull request, sertakan tujuan, daftar perubahan, screenshot jika UI berubah, bukti test, dan isu yang belum selesai. Perubahan API/constraint memerlukan review frontend dan backend. Jangan push langsung ke main/force-push tanpa kesepakatan; jangan memasukkan .env.local, node_modules, cache, credential, atau dist kecuali artifact deployment yang disetujui.

Pedoman coding agent dan kontribusi teknis: [AGENTS.md](AGENTS.md).

## Batasan

- CP tunggal tidak melakukan pencarian kombinatorial lengkap, backtracking, optimasi build, prediksi FPS atau ML. Fixed point PARTIAL tidak membuktikan solusi global tersedia.
- Kompatibilitas dibatasi atribut katalog dan C01–C13; tidak menjamin keberhasilan pemasangan fisik, revisi BIOS yang tidak tercatat, kualitas PSU atau ketersediaan barang.
- Tidak ada harga real-time, transaksi, atau rekomendasi pembelian. Katalog fixture berisi data sintetis dan gambar null; gunakan placeholder/asset lokal berizin.
- Simpan pemilihan pengguna; kandidat hasil inferensi tetap bukan pilihan eksplisit. Jangan mengisi slot otomatis seolah pengguna memilihnya.
- Mode demo hanya input tercatat, bukan implementasi AI. Untuk evaluasi akademik, jalankan engine backend asli dan tampilkan bukti pengujian.
- Backend, autentikasi, DBMS, URL hosting, versi dependensi dan lisensi repository belum ditetapkan. Jangan menyatakan lisensi open source tanpa persetujuan pemilik proyek.
- Materi dosen dan file kuliah bukan untuk dipublikasikan otomatis; hanya sertakan dokumen yang kelompok berhak bagikan. Hindari data pribadi yang tidak diperlukan.

## Dokumentasi

| Dokumen | Fungsi |
|---|---|
| [PRD_Smart_PC_Builder_IFB305.md](docs/prd/PRD_Smart_PC_Builder_IFB305.md) | Tujuan, kebutuhan, CP, CSP, constraint, planning, pengujian |
| [design.md](docs/design.md) | Visual, token, layout, UX dan aksesibilitas |
| [frontend-spec.md](docs/frontend-spec.md) | Arsitektur React, state, route, UI, testing |
| [api-contract.md](docs/api-contract.md) | Rute REST, DTO, error, constraint, log/plan |
| [mock-data.json](frontend/src/mocks/mock-data.json) | Dataset sintetis dan recorded expected responses |
| [AGENTS.md](AGENTS.md) | Batasan, workflow, konvensi, dan definition of done |

Rujukan akademik internal: materi cp algorithm.pdf dan RPS IFB-305 Kecerdasan Buatan; catat sitasi/izin sesuai ketentuan mata kuliah. Nama anggota dan URL repository dapat ditambahkan setelah dikonfirmasi oleh kelompok.

---

Smart PC Builder · IFB305 · Itenas · Proyek akademik
