# AGENTS.md — Smart PC Builder

Instruksi repository untuk coding agent (Codex, Claude Code, GitHub Copilot agent, dan alat sejenis) serta kontributor manusia. Berlaku pada seluruh repository, kecuali ada instruksi yang lebih spesifik dan konsisten di subfolder. Patuhi permintaan terbaru pemilik proyek; jangan memperlakukan contoh arsitektur lama sebagai keputusan backend final.

## 1. Konteks dan tujuan proyek

- Proyek: Smart PC Builder, tugas besar IFB305 Kecerdasan Buatan, Informatika Itenas.
- Produk: konfigurator PC dan visualisasi proses CP, bukan toko online.
- Frontend: React.js + TypeScript + Vite (SPA), bukan Next.js.
- Backend, database, autentikasi dan hosting: belum ditentukan tim. Jangan scaffold framework/DB tertentu tanpa persetujuan.
- Satu-satunya metode AI: **Constraint Posting (CP)** sesuai materi planning, dengan constraint propagation sebagai teknik internal untuk domain. Jangan menambahkan algoritma AI lain.
- Status awal: dokumen dan fixture tersedia; jangan menyatakan fitur, engine, build, test, deployment atau publikasi selesai tanpa bukti.

## 2. Baca sebelum mengubah kode

Baca file yang relevan dengan perubahan, dan instruksi subfolder jika ada.

| Urutan | Sumber | Otoritas |
|---|---|---|
| 1 | docs/prd/PRD_Smart_PC_Builder_IFB305.md | Kebutuhan produk, aturan C01–C13, CP, plan, batas metode |
| 2 | docs/design.md | Arah UI, design token, interaksi, responsive; light mode mengatasi usulan dark pada PRD |
| 3 | docs/frontend-spec.md | Arsitektur, route, state, komponen, QA |
| 4 | docs/api-contract.md | Wire DTO, endpoint, status, error, trace/plan; v0.1.0 perlu persetujuan |
| 5 | frontend/src/mocks/mock-data.json | Fixture sintetis dan expected responses; bukan sumber fakta pasar |

Jika struktur repository belum dibuat, cari dokumen sesuai nama, jangan menyimpulkan hilang tanpa memeriksa. README menjelaskan usulan layout dan status proyek.

**Resolusi perbedaan dokumen:**
- Pengguna memilih React.js, TypeScript dan Vite, tidak Next.js.
- PRD/frontend-spec menyebut contoh FastAPI/SQLite. Perlakukan sebagai proposal historis; api-contract terbaru backend-agnostic dan stack backend tetap TBD.
- Mock API dan kontrak telah dibuat; status “to be created” pada frontend-spec lama sudah tidak berlaku.
- Gunakan satu copy fixture di frontend/src/mocks/mock-data.json; bila tree aktual berbeda, adaptasikan lokasi tanpa duplikasi dan perbarui dokumentasi bersama.
- Untuk perubahan produk, semantic constraint, AI method, schema breaking atau arsitektur yang berdampak antartim, mintalah persetujuan. Jangan menebak atau mengubah agar implementasi lebih mudah.

## 3. Aturan algoritma (wajib)

### 3.1 Larangan

Jangan:
- Menggunakan BFS, DFS, UCS, A*, greedy, hill climbing, backtracking, generate-and-test, Graphplan/GSP, metaheuristic, ML, fuzzy logic, sistem rekomendasi AI terpisah, optimasi maupun solver eksternal sebagai metode tambahan.
- Membuat solver CP di frontend, menjalankan pencarian kombinasi, memilih otomatis SKU, mengganti pilihan pengguna, menyelesaikan ancaman/cycle plan secara lokal, atau membuat hasil demo seolah hasil engine aktual.
- Mengganti CP planning menjadi filter produk biasa. CP melibatkan posting binding/ordering dan PAD, causal links, partial-order plan sesuai PRD, dengan propagasi domain sebagai teknik internal.
- Menambah constraint yang belum disepakati atau menganggap data atribut hilang sebagai lulus.

Library UI, routing, sorting deterministik katalog, pagination, validasi schema, tipe data, formatting rupiah, cache, render graph, serta replay log bukan algoritma AI tambahan. Jangan menyebutnya sebagai CP atau menyamakan React Flow dengan solver graph.

### 3.2 Invariant CSP

- Record domain wajib memakai 8 kategori persis: CPU, MB, RAM, GPU, PSU, STORAGE, CASE, COOLER.
- SKU adalah string opaque, unik dalam snapshot versi; satu slot untuk setiap kategori.
- Kedelapan domain ada di snapshot (boleh kosong jika konflik). Selections berisi hanya binding eksplisit pengguna. Jangan memasukkan singleton inferred ke selections.
- Input selalu snapshot lengkap: version, budget_idr, selections, revision. Reset selections={}, hapus dengan menghapus key. Jangan kirim null SKU.
- Semua operasi uang integer IDR aman; budget positif. Data unknown tidak diubah menjadi nol atau PASS.
- Recompute backend dari snapshot awal ketika budget/selection/version berubah; tidak meneruskan domain terpangkas.
- C01–C13 mengikuti PRD dan API contract. C11 estimasi `ceil(1.25*(cpu.power_w+gpu.power_w+50))`; C13 total harga ≤ anggaran. Lower bound bukan total final.
- Constraint propagation berhenti pada fixed point atau konflik yang terdeteksi. PARTIAL tidak berarti solusi global pasti ada. Kontradiksi global dapat menghasilkan CONFLICT tanpa domain kosong.
- COMPLETE memerlukan 8 singleton, semua 13 PASS, plan.status VALID, plan.complete true, goal VerifiedBuild, tanpa goal/ancaman terbuka. Jika kontrak hasil COMPLETE tidak konsisten, anggap protocol/data error, bukan valid.
- Pertahankan input pengguna pada konflik. Jangan menyatakan konflik sebagai minimal conflict set atau kompatibilitas hardware universal.

## 4. Struktur dan tanggung jawab

Root usulan: docs/, frontend/, backend/, README.md, AGENTS.md. Backend boleh memiliki instruksi subfolder tentang stack yang telah disetujui.

Frontend memakai boundary pages → components/feature modules → hooks/API/types; shared UI tidak mengambil alih state feature maupun CP. Ikuti tree README/frontend-spec yang telah diselaraskan.

| Modul | Tugas |
|---|---|
| src/app, src/pages | App shell, routing, providers, page orchestration |
| src/components | UI layout, builder, catalog, summary dan visualizer |
| src/api | ApiPort, HTTP/fixture adapters, schema, mapper, cache keys |
| src/hooks | Query/mutation dan replay controls |
| src/stores | Zustand input, session/revision, UI state |
| src/types | Wire DTO dan normalized models |
| src/lib | Format, storage, trace projection, helpers non-AI |
| src/styles | CSS vars/design tokens dan global styles |
| src/mocks | Satu fixture kanonik |
| public | Aset lokal yang berizin |
| tests | Unit, component, integration/E2E sesuai setup |

Hindari file raksasa, duplikasi source of truth, dependensi silang melingkar, folder kosong hanya untuk memenuhi diagram, dan refactor yang tidak terkait.

## 5. Konvensi frontend

- TypeScript strict: tipe DTO dan normalized UI model terpisah; data network bertipe unknown sebelum Zod/validasi runtime. Hindari any, type assertions paksa, non-null assertion tanpa jaminan.
- React functional components dan hooks; hindari side-effect pada render. Gunakan stable key berdasarkan ID, bukan index jika item berubah urutan.
- React Router untuk route /, /builder, /visualizer, /summary, /catalog, *; jangan menambah framework/routing ganda.
- Tailwind + CSS variables/token; shared components dan native semantics. shadcn/ui dan Lucide React mengikuti rencana; jangan menambah library besar tanpa alasan.
- Zustand untuk draft budget/selections, revision/session, preferensi UI; TanStack Query untuk versi katalog, data katalog, run, trace. React Hook Form dan Zod untuk form/DTO.
- Browser fetch melalui satu adapter; jangan hard-code hostname atau fetch langsung tersebar di page.
- Nama komponen/file React PascalCase; hooks useX; fungsi/variabel camelCase; wire JSON snake_case; enum API uppercase.
- UI menggunakan bahasa Indonesia; nama produk, SKU, istilah teknis dapat dipertahankan. Gunakan Intl.NumberFormat id-ID untuk tampilan rupiah; simpan data integer.
- Jangan melakukan styling dengan menyalin tepat UI referensi retail, brand/logo/promosi. Gunakan identitas Smart PC Builder yang orisinal.
- Jangan mengubah stack frontend yang dipilih. Gunakan versi npm package yang kompatibel dengan runtime yang dipin dan lockfile; tambah dependensi dengan alasan dan bukti.

## 6. Desain, UX, aksesibilitas

Ikuti design.md: light mode, background #F7F8FA, surface #FFFFFF, primary #F7CD19, on-primary #17212C, link #1D4ED8, text #18212B. Gunakan semantic states dari token, jangan menyalin warna per komponen.

- Prioritaskan anggaran, komponen, status kompatibilitas, pemahaman eliminasi, dan tindakan berikutnya; tanpa promo palsu, rating, checkout, wishlist dan testimoni.
- Gunakan gambar produk lokal yang telah mendapat izin atau placeholder kategori; fixture image_url null bukan alasan untuk mengambil aset berlisensi tanpa izin.
- Desktop 1280 px, mobile 390 px minimum acceptance. Uji navigasi, panel builder, wrap daftar, drawer/dialog dan graph tanpa overflow halaman yang tak perlu.
- Semua kontrol memiliki label accessible, focus terlihat, keyboard, kontras memadai, status bukan hanya warna, feedback error/loading/empty/disabled, heading/focus route yang jelas.
- Graph interaktif wajib punya alternatif tabel/list yang terbaca keyboard. Tidak menampilkan chart performa selain data nyata yang berlabel.

## 7. REST API, state, dan concurrency

Rute kanonik /api/v1 (relative paths):

- Must: GET /catalog/versions; GET /components; POST /cp/runs; GET /cp/runs/{id}; GET /cp/runs/{id}/events.
- Should: POST /builds; GET /builds/{id}; POST /admin/catalog/import.
- Tidak menambah endpoint di luar scope tanpa review antartim.

HttpApiAdapter dan FixtureApiAdapter mengikuti ApiPort yang sama. Validate request/response dengan schema yang disepakati. Map field snake_case ke UI seperlunya; pertahankan nilai dan identitas. Jangan membuat data hilang. Bentuk error mengikuti api-contract.

### State dan lifecycle

1. Simpan immutable input snapshot tiap perubahan committed. Naikkan revision dan gunakan session token lokal untuk reset/version change.
2. POST run melalui mutation, bukan GET cache; batalkan request lama bila memungkinkan.
3. Abaikan response stale atau tak cocok input/revision/session. Abort tidak menjamin server tidak selesai; guard tetap wajib.
4. Saat input berubah, tandai hasil lama stale/pending; jangan menampilkan status valid seolah hasil untuk input baru.
5. GET run historis mempertahankan input/version/rules_version asli. Jangan mengganti input aktif tanpa tindakan pengguna.
6. Cache key mencakup mode serta version/filter/page atau runId/offset/limit. Hindari cache lintas fixture/live, invalidasi versi list setelah import, jangan overwrite snapshot lama.
7. Retry POST hanya atas aksi pengguna (default tanpa retry otomatis); GET boleh retry terbatas untuk transient errors. Timeout UI diusulkan 10 detik, bukan benchmark CP.
8. Tampilkan jumlah kandidat dari domain/hasil API, bukan jumlah card/filter/pagination yang terlihat.

### Status UX

| Status | Tampilan |
|---|---|
| PARTIAL | Masih belum lengkap; tampilkan kandidat/goals, bukan jaminan kompatibilitas |
| COMPLETE | Tervalidasi hanya jika bukti lengkap konsisten |
| CONFLICT | Tampilkan rule/reason, pertahankan pilihan, beri jalan ubah input |
| PLAN_CONFLICT | Tampilkan kegagalan plan dan penyebab |
| DATA_INCOMPLETE | Data penting kurang; jangan klaim PASS |
| ERROR (UI/transport) | Pesan yang bisa ditindaklanjuti, retry eksplisit, draft tetap ada |

Konflik CP adalah HTTP 200 sesuai API contract, bukan 409; non-2xx error envelope mengikuti skema. Schema malformed, 404, 422, unauthorized, HTTP 500/503, timeout dan network failure harus dibedakan. Jangan fallback diam-diam ke fixture.

## 8. Mock development

Baca metadata, catalog_versions, components, constraint_registry, scenarios, saved_builds, error_fixtures, transport_test_cases dari mock-data.json. File tersebut bukan standar response satu endpoint.

- `VITE_API_MODE=fixture` secara eksplisit; tampilkan MODE DEMO / DATA SINTETIS pada UI dan export.
- Cocokkan version, budget_idr, selections dengan urutan key diabaikan hanya pada scenario.match_mode exact_input. Diagnostic_only diaktifkan melalui test harness, bukan normal input matching.
- Response mengikuti scenario.response. Echo revision request; untuk POST berulang gunakan ID run lokal unik dan simpan snapshot immutable beserta events_url/trace agar GET konsisten. ID fixture adalah ID rekaman, bukan credential.
- Simulasikan filter dan pagination katalog biasa menurut kontrak; jangan menyaring kompatibilitas di browser.
- Paginate scenario.events ke EventPage, offset 0-based, total/event_count utuh, seq tidak berubah. Input unsupported → pesan demo belum tersedia; jangan approximate atau mencari solusi.
- Data uji sintetis yang telah tercatat bukan hasil CP nyata. Jangan menambah duration_ms/benchmark palsu. Jika perlu fixture baru, buat expected result manual atau capture dari backend aktual, label sumber dan uji konsistensi.
- Jangan masukkan error fixture atau mode debug diam-diam ke production normal. Demo build publik hanya jika eksplisit dan berlabel.

## 9. CP Visualizer

Jaga pemisahan domain graph dan plan graph.

### Domain graph

Node mewakili 8 variabel, edge/hub berdasarkan scope C01–C13; C11 dan C12 adalah ternary hub, C13 global. Identifikasi binding eksplisit vs inferred dari input/hasil, aturan aktif, alasan eliminasi dan count berdasarkan event. Jangan menurunkan constraint n-ary menjadi asumsi pairwise yang mengubah arti aturan.

### Plan graph

Render node/edge yang disediakan backend atau recorded fixture. Operator START, Select (8 terpisah), ValidateBuild, PrepareBoard, PrepareCase, Integrate, VerifyPlan, FINISH sesuai rencana. Operator PAD (preconditions/add/delete), binding, open goals, ordering/causal link dan threat/repair hanya yang diberikan. PrepareBoard dan PrepareCase independen; jangan menambahkan ordering antara keduanya. Jangan mengisi graph lengkap dari template jika status PARTIAL belum menyediakannya. Layout visual tidak menambahkan dependency logis. Validasi referensi ID, bukan memperbaiki DAG. Graph valid tidak membuktikan perakitan fisik.

### Replay

- Load seluruh halaman event run tertentu; cek run ID, seq mulai 1 tanpa gap, event_count, deduplikasi.
- INIT memuat snapshot awal. Proyeksi perubahan harus menerapkan removed_skus persis pada variable dan memeriksa count; jangan menentukan sendiri kandidat yang harus dihapus.
- Plan snapshot hanya mengganti state visual; bukan eksekusi operator CP. RESULT cocok dengan data final.
- Jika log tidak konsisten atau missing snapshot, hentikan replay dengan pesan jelas; tabel log tetap dapat dibaca. Jangan mengarang event, link, durasi atau nilai.
- Play/pause/step/seek hanya untuk log immutable, bukan request CP baru.

## 10. Backend dan keamanan

Jika bertugas di backend, pahami CP planning dan constraint registry terlebih dahulu. Implementasikan berdasarkan PRD dan keputusan stack tim; jangan menjadikan mock JSON sebagai mesin AI live. Satu-satunya evaluator CP di backend; validasi tipe dan semua referensi katalog, data penting, rules_version, dan izin resource.

- Tidak mengasumsikan FastAPI, Express, Laravel, Spring, SQLite, PostgreSQL atau DB lain sebelum disepakati.
- Gunakan parameterized query/ORM aman sesuai stack yang dipilih. Pertahankan snapshot katalog, run input, status, trace dan plan; import baru tidak menimpa versi lama. Data hasil/counter trace konsisten.
- Endpoint admin membutuhkan autentikasi/otorisasi server; metode autentikasi TBD. ID opaque bukan kontrol akses. Tentukan akses run/build/events, batas payload/rate, retensi data dan HTTPS sesuai deployment.
- Jangan menaruh token, password, private key, credential DB, atau data personal di source, fixture, VITE_* atau log. .env.example hanya placeholder publik. Hindari innerHTML dan eval dari data API.
- CORS origin sesuai host; bukan pengganti autentikasi. URL yang diterima dari API harus divalidasi sebelum dipakai untuk fetch. 
- Jangan mempublikasikan file materi dosen, asset atau data yang belum diizinkan. Jangan mengganti lisensi repository, membuka repo publik, melakukan deployment eksternal, mengubah izin atau menghapus data tanpa persetujuan.

## 11. Perintah dan pengujian

Sebelum bekerja, periksa kondisi git, README, package.json dan lockfile jika telah ada. Jangan mengklaim perintah berikut sudah berhasil pada repo yang belum diinisialisasi. Gunakan script aktual; jika belum ada, buat dalam scope scaffold atau laporkan kendala. Usulan dari frontend/:

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
npm run preview
```

npm ci membutuhkan package-lock.json. Saat initial scaffold, sepakati Node/package version, npm install, commit lockfile; setelah itu npm ci. Jangan menginstal dependency global atau menimpa versi secara luas bila tidak perlu. E2E memerlukan browser serta test server yang sesuai. Backend commands mengikuti dokumentasi stack yang nanti disetujui.

### Test minimum

| Area | Verifikasi |
|---|---|
| Schema/adapter | Missing/invalid fields, HTTP error, integer IDR, SKU kategori, versi snapshot |
| Fixture matching | Reorder key selection cocok; revision echo; unsupported dan diagnostic-only tidak terselesaikan otomatis |
| CSP sample | P2 budget 10 juta: 13→12→9 dan 25%; P2/U1: singleton, 9,6 juta, 27,27%, 294W; budget 9 juta konflik |
| User binding | Socket mismatch, hapus/reset kandidat kembali, input eksplisit tidak diubah |
| COMPLETE guard | Bukti 13 PASS, 8 singleton, plan VALID/complete; invalid payload ditolak |
| Run lifecycle | Stale response datang terakhir, race, timeout, no silent fallback, cache per mode/version |
| Visualizer | Pagination, no gap, replay count/ID konsisten, graph references, tidak mengarang edge, error log |
| UI | Semua route, empty/loading/error, form keyboard, focus, desktop 1280 & mobile 390 |
| Live | Bandingkan engine CP aktual dengan expected fixture; uji aturan, plan dan error sampai endpoint Must stabil |
| Backend | Constraint valid/batas/invalid/data hilang, budget, threat, cycle, akses admin, import atomik, retensi run |

Target p95 engine ≤ 1 detik pada dataset yang disepakati diukur dengan backend, bukan delay fixture. Test sintetis tidak membuktikan performa/akurasi nyata.

## 12. Workflow bekerja dan Git

1. Baca konteks, tentukan scope, cek perubahan yang sudah ada. Beri rencana ringkas jika tugas besar.
2. Gunakan sumber proyek dan kontrak. Tanyakan hanya keputusan yang menghalangi atau berpotensi mengubah stack/semantik/API. Jangan menunggu backend untuk pekerjaan UI yang dapat dilakukan menggunakan fixture.
3. Perubahan minimal yang relevan; jaga kerja anggota lain. Jangan revert, reset --hard, force-push atau hapus file tanpa izin.
4. Untuk perubahan lintas DTO/constraint, sertakan update schema, fixture, test, docs dan migrasi kompatibel; perubahan breaking = koordinasi kedua tim dan versi baru jika diperlukan.
5. Jalankan checks relevan setelah perubahan, catat output faktual dan kegagalan. Jangan menutupi failing tests, mematikan lint/typecheck, menghapus assertion agar lulus, atau mengarang bukti.
6. Review diff dan file sensitif. Jangan commit node_modules, dist/cache, env local, credential, dataset pribadi, atau artifact besar yang tidak diperlukan.
7. Branch/PR usulan feat/frontend-builder, feat/cp-engine, fix/trace-replay, docs/api-contract. Commit dengan prefix feat/fix/docs/test/refactor/chore yang informatif.
8. Jangan otomatis commit/push/merge/deploy/publish sebelum diminta. Jika user meminta commit, jangan menyertakan perubahan tidak terkait. PR mencantumkan scope, screenshot UI jika relevan, checks yang dijalankan, dan outstanding issues.
9. Handoff akhir: file yang diubah, alasan, perintah/test yang benar-benar dijalankan dan hasil, asumsi/keputusan baru, batasan yang masih ada. Jangan menyatakan pekerjaan selesai jika sebagian blocker tertunda.

## 13. Definition of Done

Checklist sesuai scope (jangan menandai tanpa bukti):

- [ ] Perubahan memenuhi PRD, design.md dan kontrak yang disepakati.
- [ ] Tidak ada metode AI lain, solver lokal atau keputusan CP palsu.
- [ ] Frontend React SPA dan stack backend tetap sesuai keputusan tim.
- [ ] API/fixture tervalidasi, error dan state lengkap, semua ID/version konsisten.
- [ ] Run terkini terpisah dari run historis; input user dipertahankan.
- [ ] Visualizer/summary hanya mencerminkan data yang tersedia.
- [ ] Responsive, accessible, original branding, tidak ada fitur e-commerce fiktif.
- [ ] Typecheck, lint, unit/component tests, build dan E2E relevan berjalan; jika belum bisa, sebutkan sebab dan langkah verifikasi.
- [ ] Tidak ada secret, aset tanpa izin atau perubahan di luar scope.
- [ ] README dan kontrak diperbarui jika perilaku/setup berubah; perubahan lintas tim direview.
- [ ] Handoff berisi keterbatasan data fixture versus engine asli, dan hasil uji aktual.

## 14. Keputusan yang masih terbuka

Backend framework/language/database dan folder detail; final wire DTO/rules_version/retensi trace; layanan hosting dan port; metode autentikasi/admin; versi Node dan dependency; scope fitur Should; nama anggota, repository URL, lisensi, izin materi/aset. Jangan isi sebagai fakta tanpa konfirmasi.

Versi dokumen: 1.0 (draft panduan kontribusi, selaras dengan API contract 0.1.0 dan fixture 1.0.0).
