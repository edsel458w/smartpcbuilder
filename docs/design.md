# Smart PC Builder — Design Specification

**Versi:** 1.0  
**Proyek:** Tugas Besar IFB305 Kecerdasan Buatan, Informatika Itenas  
**Rujukan:** PRD_Smart_PC_Builder_IFB305.docx v1.0, khususnya Bab 3–9 dan 10; gambar referensi UI perangkat keras yang dipilih (1798731886607.png).  
**Status:** Pedoman desain dan implementasi frontend, belum berupa aplikasi yang diuji.

## 1. Design direction

Smart PC Builder adalah **website konfigurator perakitan PC dan visualisasi Constraint Posting (CP)**, bukan toko online. Pengguna menetapkan budget, memilih komponen bebas urutan, melihat reduksi kandidat, memperbaiki konflik, dan memperoleh konfigurasi beserta rencana parsial yang tervalidasi.

Gunakan karakter visual referensi: **light mode, putih bersih, grid kartu perangkat keras, gambar produk nyata, aksen kuning, aksen biru untuk tautan, panel abu-abu lembut, dan hero yang menonjolkan perangkat keras**. Terjemahkan gaya ini ke antarmuka konfigurator yang berbeda secara visual dan struktural: identitas Smart PC Builder, navigasi berbasis tugas, komposisi hero dan kartu yang baru, tanpa menyalin logo, merek, teks, banner, atau susunan persis referensi.

### 1.1 Prinsip produk

- Satu tindakan utama per area: mulai merakit, pilih komponen, lihat propagasi, atau selesaikan build.
- Prioritaskan spesifikasi, kompatibilitas, ketersediaan kandidat, dan anggaran; jangan tampilkan promo fiktif, rating, stok belanja, keranjang, checkout, wishlist, atau testimoni.
- Visual harus menjelaskan **mengapa** kandidat dieliminasi dan kapan sistem belum bisa menyimpulkan konfigurasi lengkap.
- Backend CP Engine adalah sumber kebenaran hasil. Tidak ada AI rekomendasi tambahan, pencarian solusi otomatis, ML, GSP, atau backtracking di frontend.
- Mode terang menggantikan usulan awal dark/teal pada PRD §9.5 berdasarkan referensi terbaru. Seluruh fungsi, aturan, endpoint, dan batasan PRD dipertahankan.
- Bahasa UI Indonesia; nama perangkat keras, SKU, istilah CP, dan identifier teknis tetap dalam bentuk yang umum digunakan. Harga format rupiah, bukan USD.

### 1.2 Identitas visual

| Atribut | Spesifikasi |
|---|---|
| Nama | Smart PC Builder |
| Logo | Wordmark sederhana dengan ikon chip/komponen geometris orisinal; jangan menggunakan logo Onetech atau retailer lain |
| Karakter | Teknologi, presisi, bersih, mudah dipindai |
| Light mode | Default dan satu-satunya tema MVP |
| Hirarki | Produk dan angka utama menonjol; status serta alasan punya area khusus |
| Gambar | Foto perangkat keras berkualitas baik, tampak jelas, latar putih/netral |
| Ikon | Lucide atau set outline konsisten; ukuran 20–24 px |

## 2. Design tokens

### 2.1 Warna

Gunakan semantic tokens agar komponen tidak mengikat warna langsung dengan status.

| Token | Hex | Penggunaan |
|---|---|---|
| background | #F7F8FA | Latar halaman |
| surface | #FFFFFF | Header, kartu, panel |
| surface-muted | #F1F3F6 | Hero, area gambar dan skeleton |
| surface-strong | #17212C | Panel informasi kontras / hero aksen |
| text | #18212B | Teks utama |
| text-secondary | #485563 | Teks sekunder, spesifikasi |
| text-muted | #586675 | Metadata, caption |
| border | #DDE2E8 | Divider dan border kartu |
| control-border | #8995A3 | Outline kontrol/form |
| primary | #F7CD19 | CTA utama, penanda aktif |
| primary-hover | #E6BA07 | Hover CTA utama |
| primary-pressed | #D5AA00 | Active CTA utama |
| on-primary | #17212C | Teks pada tombol kuning |
| link | #1D4ED8 | Tautan, info interaktif |
| focus | #1D4ED8 | Focus ring |
| success-bg | #EAF7EF | Status tervalidasi |
| success-text | #166534 | Status lulus |
| warning-bg | #FFF3CD | Status sebagian/tertunda |
| warning-text | #854D0E | Teks peringatan |
| danger-bg | #FDECEC | Konflik/eliminasi |
| danger-text | #B42318 | Teks konflik |
| info-bg | #EAF2FF | Informasi dan pilihan otomatis |
| info-text | #1E40AF | Teks informasi |

**Aturan warna:** tombol kuning menggunakan teks gelap, bukan putih. Jangan menggunakan kuning sebagai teks kecil di atas latar putih. Status selalu memakai ikon + label, bukan warna saja. Validasi kontras WCAG AA (4,5:1 untuk teks normal, 3:1 teks besar dan kontrol) ketika mengimplementasikan.

```css
:root {
  --background: #F7F8FA;
  --surface: #FFFFFF;
  --surface-muted: #F1F3F6;
  --surface-strong: #17212C;
  --text: #18212B;
  --text-secondary: #485563;
  --text-muted: #586675;
  --border: #DDE2E8;
  --control-border: #8995A3;
  --primary: #F7CD19;
  --primary-hover: #E6BA07;
  --primary-pressed: #D5AA00;
  --on-primary: #17212C;
  --link: #1D4ED8;
  --focus: #1D4ED8;
  --success-bg: #EAF7EF;
  --success-text: #166534;
  --warning-bg: #FFF3CD;
  --warning-text: #854D0E;
  --danger-bg: #FDECEC;
  --danger-text: #B42318;
  --info-bg: #EAF2FF;
  --info-text: #1E40AF;
  --radius-card: 12px;
  --radius-input: 8px;
  --shadow-popover: 0 8px 24px rgb(23 33 44 / 10%);
}
```

### 2.2 Tipografi

Gunakan Inter atau font sistem `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Bundel font secara lokal untuk prototipe offline. Gunakan angka tabular untuk harga dan metrik.

| Style | Desktop | Mobile | Weight |
|---|---|---|---|
| Display (hero) | 40/48 px | 30/38 px | 650–700 |
| H1 | 28/36 px | 24/32 px | 650–700 |
| H2 | 22/30 px | 20/28 px | 600 |
| H3 | 18/26 px | 17/24 px | 600 |
| Body | 16/24 px | 16/24 px | 400 |
| Label / metadata | 14/20 px | 14/20 px | 500 |
| Caption teknis | 12/18 px | 12/18 px | 400 |
| Metrik | 24/32 px | 22/30 px | 650, tabular |
| SKU / rule ID | 13/20 px | 13/20 px | monospace |

Hindari huruf kapital untuk paragraf dan judul panjang. Maksimum lebar teks hero sekitar 42 karakter per baris.

### 2.3 Spacing, radius, dan elevasi

- Spacing skala 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Padding kartu 16–20 px; section gap 32–48 px; gap grid 16–24 px.
- Radius 8 px kontrol; 12 px kartu; 20 px hero; badge pill.
- Border 1 px; bayangan halus untuk dropdown, sticky panel, drawer. Hindari bayangan besar dan efek neon.
- Button/input tinggi minimum 44 px; icon button target sentuh minimum 44 × 44 px.
- Focus ring 2 px dengan offset 2 px. Disabled state memiliki label/alasan, bukan hanya opacity.

## 3. Layout dan navigasi

### 3.1 Struktur global

Desktop: header ringkas dengan logo, navigasi utama, dan CTA "Mulai merakit" (di Home) atau shortcut "Lanjutkan build" jika ada draft. Header task-based menggantikan header toko, search global dan promo bar yang tidak dibutuhkan. Pada halaman Builder/Visualizer tampilkan breadcrumb opsional hanya jika membantu kembali ke halaman sebelumnya.

| Breakpoint | Perilaku |
|---|---|
| < 640 px | 1 kolom utama; padding 16 px; navigasi ringkas, drawer menu, bottom sticky bar Builder |
| 640–1023 px | 2 kolom kartu; padding 24 px; panel ringkasan dapat dikolaps |
| 1024–1279 px | 12 kolom; padding 24 px; Builder 2 kolom + panel ringkasan sesuai ruang |
| ≥ 1280 px | 12 kolom; max-width 1440 px; margin auto; padding 32 px; layout Builder 3 panel |

Header desktop 72 px; mobile 64 px. Gunakan `main`, `nav`, `aside`, heading bertingkat dan skip link. Sticky header/summary tidak menutupi fokus keyboard atau konten.

### 3.2 Sitemap

| Halaman | Route | Tujuan |
|---|---|---|
| Beranda | / | Pengenalan, akses awal perakitan, kategori |
| Rakit PC | /builder | Budget, pemilihan dan evaluasi komponen |
| CP Visualizer | /visualizer | Graph domain dan graph rencana parsial; trace aktual |
| Ringkasan | /summary | Build, daya estimasi, constraint dan rencana; ekspor |
| Katalog | /catalog | Jelajah SKU, sumber dan versi; impor admin terlindung |

Navigasi: Beranda, Rakit PC, CP Visualizer, Ringkasan, Katalog. Gunakan ikon dan teks untuk navigasi; aktif ditandai garis/underline kuning serta `aria-current="page"`. Jika run belum tersedia, Visualizer dan Ringkasan menampilkan empty state dengan CTA ke Builder; jangan menampilkan statistik fiktif.

## 4. Page specifications

### 4.1 Beranda — /

**Tujuan:** pengguna segera memahami bahwa sistem dapat membantu merakit PC dengan batasan kompatibilitas dan budget.

**Komposisi desktop:**

1. Header.
2. Hero asimetris (7/5 kolom): teks utama “Rakit PC yang sesuai kebutuhanmu” dan subjudul “Pilih komponen, atur anggaran, dan periksa kompatibilitas dengan Constraint Posting.” CTA kuning **Mulai merakit** ke /builder, tautan sekunder **Lihat katalog**. Di sisi kanan foto PC atau komponen yang dipotret bersih dengan detail visual sederhana, tanpa banner promosi.
3. Strip tiga kemampuan: “Kompatibilitas komponen”, “Batas anggaran”, “Jejak constraint” dengan ikon dan penjelasan singkat.
4. Section “Pilih kategori komponen” — grid 4 × 2 kartu pada desktop, 2 × 4 pada mobile. CPU, Motherboard, RAM, GPU, PSU, Storage, Casing, CPU Cooler. Klik membuka katalog dengan filter kategori atau Builder pada kategori terkait, sesuai label tombol.
5. Section “Cara kerja” tiga langkah: tentukan budget → pilih komponen → periksa constraint dan rencana.
6. Footer minimal: nama produk, konteks tugas besar IFB305, link halaman utama. Tidak ada newsletter, payment logo atau promo palsu.

```text
[Logo]      Beranda   Rakit PC   CP Visualizer   Ringkasan   Katalog
┌─────────────────────────────────┬──────────────────────┐
│ Rakit PC yang sesuai kebutuhanmu │ Foto PC/perangkat    │
│ Penjelasan singkat + CTA          │ keras aktual         │
│ [Mulai merakit] [Lihat katalog]   │                      │
└─────────────────────────────────┴──────────────────────┘
[Kompatibilitas]     [Batas anggaran]     [Jejak constraint]
Pilih kategori komponen
[CPU] [Motherboard] [RAM] [GPU]
[PSU] [Storage]     [Case] [Cooler]
Cara kerja: 1. Budget  →  2. Pilih  →  3. Validasi
Footer
```

Mobile: hero menjadi vertikal, teks dan CTA di atas gambar; jangan memakai carousel otomatis. Kartu kategori tetap dua kolom.

### 4.2 PC Builder — /builder

**Tujuan:** konfigurasi interaktif dengan feedback CP setelah setiap perubahan yang sah.

Desktop ≥ 1280 px: sidebar slot 260–280 px, panel utama flex min-width: 0, sidebar ringkasan 300–320 px. Pada 1280 px, sidebar dapat menjadi 240 px dan ringkasan 288 px jika dibutuhkan. Jangan memaksakan kartu terlalu sempit.

- **Header halaman:** “Rakit PC”, versi katalog aktif, tombol “Reset” (dialog konfirmasi), indikator proses.
- **Budget:** input IDR tanpa desimal, contoh placeholder “10.000.000”; tombol Terapkan/Enter memicu run. Validasi integer positif di UI dan backend. Format `Rp10.000.000`; kirim nilai integer 10000000.
- **Panel slot:** 8 kategori, setiap baris gambar/ikon, nama, jumlah kandidat, status dan tombol Pilih/Ubah/Hapus. Kategori bebas dipilih dalam urutan apa pun; tidak ada wizard step yang wajib dilewati.
- **Panel kandidat:** judul kategori aktif, search, filter merek/atribut, toggle “Kandidat dieliminasi”, urut nama/harga sebagai filter tampilan. Tampilkan kartu produk dengan foto, merek/nama, 2–3 atribut relevan, harga, status, alasan dan CTA.
- **Panel ringkasan:** Budget, total pilihan eksplisit (atau subtotal nilai tunggal yang diberi label terpisah), batas bawah biaya seluruh domain, kandidat awal→setelah binding→tersisa, DRR, status run, link “Lihat propagasi”. Saat COMPLETE, tampilkan total akhir dan sisa budget; tombol “Lihat ringkasan”.
- **Conflict callout:** panel di atas kandidat saat CONFLICT/PLAN_CONFLICT, tampilkan ID aturan, kondisi dan kategori terdampak. Tindakan “Ubah pilihan” atau “Ubah budget” menuju kontrol yang relevan; tidak mengganti komponen secara diam-diam.
- **Draft:** jika FR-08 tersedia, simpan pilihan, budget, versi katalog; tampilkan status penyimpanan. Undo/hapus/reset adalah tindakan pengguna eksplisit yang memulai run baru.

```text
Rakit PC                         Katalog: demo-1      [Reset]
Anggaran maksimal [ Rp 10.000.000                   ] [Terapkan]
[Status run / konflik jika ada]
┌────────────────────┬────────────────────────┬──────────────────────┐
│ Slot komponen      │ Power Supply           │ Ringkasan            │
│ CPU  P2  Dipilih   │ [Cari ...] [Filter]    │ Budget 10.000.000    │
│ MB   M2  Terbatas  │ 2 kandidat tersisa     │ Batas bawah 9.600.000│
│ RAM  R2  Terbatas  │ [foto] U1 / 450 W      │ PARTIAL              │
│ GPU  G1  Terbatas  │ Rp600.000 [Pilih]      │ Awal 13 / Binding 12│
│ PSU  2 kandidat   │ [foto] U2 / 650 W      │ Tersisa 9 / DRR 25% │
│ Storage / Case /   │ Rp900.000 [Pilih]      │ [Lihat propagasi]    │
│ Cooler             │ [Kandidat dieliminasi] │ [Lihat ringkasan*]   │
└────────────────────┴────────────────────────┴──────────────────────┘
* Konfigurasi final hanya tersedia sebagai COMPLETE setelah validasi.
```

Mobile 390 px: budget → slot kategori (ringkas, grid 2 kolom tanpa kehilangan label) → panel kandidat → detail. Gunakan bottom sticky bar dengan status, budget/batas bawah dan tombol “Ringkasan” atau “Lihat CP”; panel ringkasan penuh tersedia lewat drawer. Sediakan padding bawah agar tombol tidak menutup kartu terakhir.

#### Perilaku kartu kandidat

| Status kandidat | Tampilan | Aksi |
|---|---|---|
| Masih dalam domain | Border netral, “Kandidat tersisa” | Pilih |
| Pilihan eksplisit | Border biru, check, label “Dipilih” | Ubah/Hapus |
| Domain singleton hasil CP | Info biru, “Satu kandidat tersisa” | Lihat detail; bukan disamakan dengan pilihan pengguna |
| Tereliminasi | Label “Tidak kompatibel” / “Melampaui anggaran”, ikon x, rule ID | Detail alasan; Pilih nonaktif |
| Data belum lengkap | Label “Data belum terverifikasi” | Detail sumber; jangan dapat dipilih dalam domain valid |

Jangan menyatakan setiap kandidat tersisa pasti punya solusi global. Label “Tersisa” aman untuk PARTIAL; “Tervalidasi” hanya pada build COMPLETE atau constraint yang memang telah lulus.

### 4.3 CP Visualizer — /visualizer

**Tujuan:** fitur utama demonstrasi akademik CP; jelaskan propagasi domain dan planning non-linear menggunakan trace backend, bukan visualisasi palsu atau AI chat.

- Header: “CP Visualizer”, run ID, katalog/rules version, status dan tombol kembali Builder.
- Metrik: Awal, Setelah binding, Tersisa, Reduksi CP, Iterasi, Waktu eksekusi; unit eksplisit. Gunakan status N/A jika pembagi nol atau metrik tidak tersedia.
- Segmented tabs **Domain** dan **Rencana (Plan)**, default Domain.
- Workspace desktop: graph canvas 65–70% dan inspector 30–35%; timeline lebar penuh di bawah. Desktop minimum tinggi canvas 400 px. Mobile: kanvas ≥ 320 px, pan/zoom, inspector di bawah, navigasi tabel alternatif.
- Kontrol replay: Awal, Sebelumnya, Play/Pause, Berikutnya, Akhir; nomor event “4 / 12”, progres, filter ID constraint/event type dan kecepatan replay (opsional). Filter tampilan event tidak mengubah state run.
- Saat klik node/edge/event, inspector menampilkan informasi terkait; tombol “Kembali ke kondisi akhir” mengembalikan snapshot akhir. Snapshot replay tidak mengubah pilihan Build.
- Gunakan React Flow sebagai rendering graph, bukan AI engine. Node/edge berasal dari domain, aturan dan plan/trace backend. Posisi node deterministik agar tidak bergeser setiap event.

#### Domain tab

- Node kategori: nama, icon, jumlah kandidat sebelum → sesudah; pilihan eksplisit dan singleton CP dibedakan.
- Edge dua arah untuk aturan biner (C01–C10 sesuai scope aktual); label rule ID.
- Node constraint ternary/global C11 (CPU, GPU, PSU), C12 (PSU, GPU, MB), C13 (seluruh kategori, Budget) sebagai hub yang terhubung ke scope. Jangan menyederhanakan constraint global menjadi aturan pasangan yang salah.
- Edge/node aktif disorot biru atau kuning; node yang kosong merah dengan teks “0 kandidat”. Checklist/tabel menunjukkan kandidat bertahan dan tereliminasi, bukan hanya grafik.
- Inspector: ID aturan, atribut konflik, nilai sebelum/sesudah, alasan (dukungan lokal tidak ditemukan/lower bound budget) dan daftar kandidat.

#### Plan tab

- Node START, Select(i,v) (8 kategori), ValidateBuild, PrepareBoard, PrepareCase, Integrate, VerifyPlan, FINISH.
- Node menampilkan label operator dan status: belum bound, siap, goal tervalidasi, atau konflik. Tidak menandai langkah fisik sudah dilakukan.
- Edge solid berarah = ordering constraint (a ≺ b). Edge putus-putus berarah = causal link dengan label predikat; tersedia legend dan toggle. Edge transitif boleh disembunyikan secara visual, tanpa menghapus data.
- Dua langkah independen PrepareBoard dan PrepareCase diletakkan sejajar, tanpa edge di antara keduanya.
- Inspector operator: P (precondition), A (add), D (delete), binding, open goals, ancaman link dan repair, fungsi pemandu CP berdasarkan event aktual.
- PARTIAL: tampilkan node template belum bound, goal belum tercapai. PLAN_CONFLICT: tampilkan ancaman/siklus yang ditemukan dan opsi revisi pilihan; tidak auto mencari alternatif. Goal VerifiedBuild hanya tervalidasi pada COMPLETE.
- Rencana adalah representasi konseptual dependensi, bukan panduan perakitan fisik.

```text
CP Visualizer      Run r1 • Katalog demo-1      [Kembali ke Rakit PC]
[Awal 13] [Setelah binding 12] [Tersisa 9] [Reduksi CP 25%] [Status PARTIAL]
[ Domain | Rencana (Plan) ]
┌────────────────────────────────────┬────────────────────────────┐
│ [CPU] ─ C01 ─ [MB] ─ C03 ─ [RAM] │ Detail event                │
│ [GPU] ─ C07 ─ [Case]              │ C03 · RAM type            │
│       [C13: Budget]               │ R1 DDR4 dieliminasi       │
│ [Fit view] [+] [−] [Legend]       │ Domain RAM: 2 → 1          │
│                                    │ M2 mendukung DDR5          │
└────────────────────────────────────┴────────────────────────────┘
[Awal] [Sebelum] [Play/Pause] [Berikut] [Akhir]     Event n / N
Timeline: INIT → USER_BINDING → SEPARATION → PASS_END → RESULT
```

### 4.4 Build Summary — /summary

**Tujuan:** dokumentasikan hasil run tanpa mengklaim optimalitas global.

- Status utama, versi katalog dan waktu run; tombol “Ubah build” kembali Builder.
- Untuk COMPLETE: judul “Konfigurasi tervalidasi”, total harga, batas budget, sisa budget, estimasi kebutuhan PSU (W), rating PSU terpilih (W), jumlah aturan lulus/aktif.
- Tabel 8 kategori: gambar mini, nama/SKU, spesifikasi ringkas, harga, sumber snapshot. Di mobile tampilkan kartu vertikal atau tabel scroll dengan label kategori.
- Daftar seluruh C01–C13 dengan status Lulus / Gagal / Belum dievaluasi dan alasan jika tersedia.
- Preview partial-order plan; tombol “Buka CP Visualizer” ke tab Plan untuk run yang sama.
- Ekspor JSON/CSV konfigurasi dan trace jika FR-10 tersedia; sertakan run ID, versi katalog/aturan, status, metrik yang tersedia.
- PARTIAL: ringkasan sementara berlabel jelas, bounds, kategori belum final dan CTA “Lanjutkan pemilihan”; jangan menampilkan hasil final atau klaim 100% kompatibel.
- CONFLICT/PLAN_CONFLICT: alasan aktual dan CTA revisi; tidak ada label build selesai.
- Catatan estimasi: “Daya, dimensi, pendinginan, dan kompatibilitas berdasarkan aturan/data yang dimodelkan. Verifikasi spesifikasi resmi sebelum merakit.”

### 4.5 Component Catalog — /catalog

**Tujuan:** akses katalog transparan; bukan sistem transaksi.

- Heading “Katalog komponen”, versi dataset, tanggal snapshot, hasil jumlah data.
- Search, filter kategori, merek/atribut, rentang harga, urut, pagination. Filter adalah tampilan, bukan pemilihan AI.
- Grid 3–4 kartu desktop, 2 kartu tablet, 1–2 mobile sesuai lebar. Alternatif daftar/tabel untuk admin.
- Kartu katalog: foto SKU yang benar, nama/merek, kategori, atribut, harga snapshot, status data, link “Detail spesifikasi”. Detail memperlihatkan sumber URL dan checked_at; baru tawarkan “Pilih untuk build” melalui Builder dan engine.
- Detail drawer/modal: spesifikasi kategori lengkap, versi dan sumber. Data demo diberi badge “Data sintetis”; gambar generik tidak diklaim sebagai gambar SKU asli.
- Mode admin lokal terlindung (FR-09): import CSV/JSON dengan preview, validasi baris, daftar kesalahan/karantina, jumlah data valid/invalid, konfirmasi buat versi baru. Error tidak menimpa katalog aktif. Tidak menampilkan kontrol admin pada pengguna biasa.
- Katalog versi lama: baca snapshot asli atau migrasi secara eksplisit disertai revalidasi; tidak memperbarui harga/draft tanpa persetujuan pengguna.

## 5. Komponen UI reusable

| Komponen | Props/data utama | Variants/state |
|---|---|---|
| AppHeader / NavLink | route, draft state | active, mobile drawer |
| Button | label, icon, action | primary kuning, secondary outline, ghost, destructive, loading, disabled |
| FormField / CurrencyInput | label, raw value, validation | default, invalid, disabled |
| Card / SectionHeader | title, content, action | default, selected, neutral |
| CategoryTile / ComponentSlot | category, count, selection, status | empty, remaining, bound, singleton, conflict |
| ProductCard | sku, name, image, attrs, price, status | catalog, candidate, selected, eliminated |
| StatusBadge / StatusBanner | status, label, icon, message | partial, complete, conflict, plan conflict, error |
| MetricCard | value, label, unit, description | number, N/A, warning |
| BudgetSummary | B, subtotal, lower_bound, total, remaining | pending, partial, complete, conflict |
| ConstraintRow | rule_id, scope, status, reason | pass, fail, unknown |
| DomainNode / ConstraintHub | domain counts, rule scope | normal, active, reduced, empty |
| OperatorNode / PlanEdge | operator, PAD, order/causal link | template, bound, threatened, validated |
| TraceTimeline / ReplayControls | events, seq, cursor, playing | idle, playing, end, empty |
| InspectorPanel | selected node/edge/event | domain, rule, PAD, conflict |
| EmptyState / ErrorState / Skeleton | message, next action | no run, no results, error, loading |
| Dialog / Drawer / Toast | title, message, action | confirm, detail, feedback |
| DataTable / Pagination | rows, columns, total | empty, loading, sort, paged |

### 5.1 Product imagery

Gunakan gambar perangkat keras asli dari vendor atau aset berlisensi/diizinkan sesuai SKU, dengan sumber dan alt text. Rasio gambar 4:3 atau 1:1, `object-fit: contain`, latar putih/abu-abu, padding 12–16 px. Prioritaskan gambar yang benar daripada ilustrasi generik. Simpan aset lokal untuk prototipe offline; fallback memakai ikon kategori atau placeholder netral dengan label “Gambar belum tersedia”. Tidak mengunduh gambar pihak ketiga tanpa hak pakai; jangan menggunakan logo/identitas referensi sebagai branding sendiri.

## 6. Interaction, status, and feedback

### 6.1 Run state mapping

| Backend state | Label UI | Warna / ikon | Perilaku |
|---|---|---|---|
| Belum ada run | Belum dihitung | Neutral / circle | Isi budget dan mulai |
| Request pending | Menghitung constraint… | Info / loader | Tampilkan loading, jangan tampilkan hasil lama sebagai baru |
| PARTIAL (fixed point) | Perlu pilihan lanjutan | Warning / clock | Kandidat tersisa dan open goals; user memilih sendiri |
| COMPLETE | Konfigurasi tervalidasi | Success / check-circle | Seluruh 8 variabel singleton, C01–C13 lulus dan plan valid |
| CONFLICT | Konflik constraint | Danger / alert-circle | Domain kosong atau validasi akhir gagal; tampilkan rule dan alasan |
| PLAN_CONFLICT | Konflik rencana | Danger / alert-triangle | Ancaman atau siklus tak terselesaikan; revisi secara eksplisit |
| ERROR / DATA_INCOMPLETE | Tidak dapat menghitung | Danger / alert | Tampilkan error data/server/timeout; retry, simpan input |

`STABLE` adalah istilah kondisi fixed point, bukan status API baru bila respons menyatakan PARTIAL. Jangan menyamakan stabil dengan konfigurasi valid lengkap. Semua label status memakai teks, ikon dan warna.

### 6.2 Flow utama

1. Masuk Builder; load katalog dan versi, set budget valid.
2. Panggil CP run awal; terima domain/result.
3. Pengguna pilih SKU dari kategori yang diinginkan; simpan binding eksplisit.
4. Inkrementasikan revision; kirim versi, budget, dan semua pilihan terkini; tampilkan loading.
5. Terima respons dengan revision yang sama; render domain, metrik, alasan eliminasi.
6. PARTIAL → pilih kandidat lain secara manual. CONFLICT → revisi pilihan/budget secara eksplisit. COMPLETE → Summary dan graph plan tervalidasi.
7. Hapus, ubah, reset, atau undo memulai run dari katalog dasar dan pilihan terbaru. Data trace lama tetap tersimpan.
8. Visualizer memainkan event run ID yang dipilih, tidak menjalankan solver atau mengubah draft.

### 6.3 Loading, empty dan error

- Skeleton kartu dan metrik sementara load katalog; gunakan loading label saat run, `aria-busy`.
- Jika katalog kosong, tampilkan “Belum ada data komponen” dan link Katalog (admin dapat import).
- Jika search/filter tidak cocok, tampilkan “Tidak ada hasil untuk filter ini”, tombol reset filter; bedakan dari domain kosong karena CP.
- HTTP 422: field-specific error, fokus pada input salah. HTTP 404: versi/run tidak ditemukan, kembali Builder tanpa kehilangan draft. 401/403: admin tidak berizin. 409: tampilkan konflik versi, minta reload/review. 500/503/timeout: retry; status ERROR, bukan PARTIAL atau COMPLETE.
- Toast hanya untuk feedback aksi ringan (draft tersimpan/ekspor); konflik dan kesalahan tetap terlihat dalam halaman.
- Perubahan input cepat memakai request revision dan pengabaian respons kedaluwarsa. Tombol Pilih tidak memicu aksi kedua saat perubahan yang sama sedang diproses; kontrol Ubah/Hapus tetap terjangkau setelah respons.
- Animasi 150–200 ms untuk hover/transisi; hormati `prefers-reduced-motion`, tidak ada carousel auto-play. Replay hanya atas tindakan pengguna.

## 7. Data binding dan API integration

Frontend sesuai PRD: React + TypeScript + Tailwind CSS, React Flow untuk graph. Backend FastAPI dan katalog SQLite. Gunakan semantic tokens pada Tailwind/CSS, bukan skema warna hardcoded per halaman. Jangan membuat ulang evaluasi constraint di browser.

### 7.1 Route data requirements

|/api/v1 endpoint|Penggunaan|
|---|---|
| GET /catalog/versions | Load versi, snapshot |
| GET /components?version=&category=&q=&page=&limit= | Katalog dan detail kandidat |
| POST /cp/runs | Budget dan seluruh pilihan terkini; domain, plan, metrics, conflict |
| GET /cp/runs/{id} | Ambil/revisit hasil dan graph |
| GET /cp/runs/{id}/events?offset=&limit= | Timeline dan replay bertahap |
| POST /builds | Simpan draft tervalidasi (Should) |
| GET /builds/{id} | Restore draft (Should) |
| POST /admin/catalog/import | Impor katalog terlindung (Should) |

```ts
type Category = "CPU" | "MB" | "RAM" | "GPU" |
                "PSU" | "STORAGE" | "CASE" | "COOLER";

type RunStatus = "PARTIAL" | "COMPLETE" | "CONFLICT" |
                 "PLAN_CONFLICT" | "ERROR" | "DATA_INCOMPLETE";

type RunRequest = {
  version: string;
  budget_idr: number;
  selections: Partial<Record<Category, string>>;
  revision: number;
};

type RunMetrics = {
  initial: number;
  after_binding: number;
  remaining: number;
  propagation_reduction_pct: number | null;
  iterations?: number;
  duration_ms?: number;
};
```

Tipe di atas pedoman adapter frontend, bukan perubahan kontrak resmi API. Cocokkan field tambahan dengan schema backend sebelum implementasi (misalnya lower_bound, subtotal, total, constraints, conflict, plan nodes/edges, open_goals). Field belum tersedia ditampilkan N/A/“Belum tersedia”; jangan mengarang hasil.

Simpan state UI terpisah: `activeCategory`, `searchQuery`, `showEliminated`, `selectedGraphItem`, `replayCursor`. State build memuat versi, budget, binding user, revision, currentRunId dan currentResult. Node/edge graph dan domain diambil dari respons nyata. Untuk alasan eliminasi gunakan `cp_events` dan snapshot domain, bukan asumsi berdasarkan merek.

### 7.2 Metrik dan format

- Budget B, total final, dan harga integer IDR. Gunakan `Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })`.
- DRR = (N_after_binding − N_final) / N_after_binding × 100%; dibedakan dari reduksi gabungan termasuk binding. Bila denominator nol → N/A.
- Batas bawah biaya = jumlah harga minimum tiap domain menurut engine; label “Batas bawah (bukan total final)”.
- Daya/PSU (W) ditandai estimasi sesuai C11. Completion rate hanya dihitung dari variabel singleton, dan tidak otomatis berarti COMPLETE.
- Trace: INIT, POST_CONSTRAINT, USER_BINDING, SEPARATION, PASS_END, STEP_ADDITION, ESTABLISHMENT, PROMOTION, THREAT/REPAIR, RESULT. Tampilkan sequence, rule ID, iteration/pass, alasan, dan before/after asli.

## 8. Constraint reference (UI labels)

Gunakan wording singkat yang berkaitan dengan aturan asli, detail predikat tetap di panel inspector.

| ID | Label UI | Scope |
|---|---|---|
| C01 | Kecocokan socket | CPU, MB |
| C02 | Dukungan CPU dan BIOS | CPU, MB |
| C03 | Tipe RAM | MB, RAM |
| C04 | Kapasitas dan slot RAM | MB, RAM |
| C05 | Interface dan form factor storage | MB, Storage |
| C06 | Form factor motherboard | MB, Case |
| C07 | Panjang GPU | GPU, Case |
| C08 | Socket dan kapasitas cooler | CPU, Cooler |
| C09 | Tinggi cooler | Cooler, Case |
| C10 | Form factor PSU | PSU, Case |
| C11 | Daya minimum PSU (estimasi) | CPU, GPU, PSU |
| C12 | Konektor daya | PSU, GPU, MB |
| C13 | Total biaya vs anggaran | Semua kategori |

Label tidak mengubah logika, severity, atau versi constraint. Semua 13 aturan adalah hard constraint MVP.

## 9. Demo fixture dan acceptance checklist

Fixture berikut berasal dari contoh sintetis PRD §6.8; jangan tampilkan sebagai harga pasar/data katalog nyata.

| Aksi | Feedback yang harus terlihat |
|---|---|
| Budget Rp10.000.000; katalog demo | 13 nilai domain awal (sebelum propagasi) |
| Pilih CPU P2 / AM5 | Binding mengurangi 13→12; C01 dan C03 mengeliminasi M1/R1; C13 mengeliminasi G2; tersisa 9; DRR 25%; PARTIAL |
| Buka Visualizer | Trace sebenarnya; detail aturan, angka sebelum/sesudah, node domain dan template plan |
| Pilih PSU U1 (450 W) | 8 singleton; total Rp9.600.000; sisa Rp400.000; estimasi kebutuhan 294 W; COMPLETE hanya bila semua validasi/plan lulus |
| Buka Plan | PrepareBoard dan PrepareCase sejajar, link kausal serta PAD terlihat; goal tervalidasi |
| Ubah budget menjadi Rp9.000.000 | CONFLICT C13; pilihan tetap tercatat dan pesan batas bawah melampaui anggaran |
| Naikkan budget lagi | Run recompute; kandidat dapat kembali berdasarkan katalog dan pilihan |

### 9.1 Traceability PRD

| Kebutuhan | UI / komponen | Kriteria penerimaan |
|---|---|---|
| FR-01 | Builder, CurrencyInput, Catalog | Domain awal dan budget tervalidasi, versi terlihat |
| FR-02 | Slot, ProductCard | Pilih/ubah/hapus bebas urutan, revision terbaru |
| FR-03 | Kandidat, MetricCard | Hasil propagasi sesuai backend |
| FR-04 | StatusBanner, Inspector | Konflik punya rule/alasan; pilihan tidak diganti diam-diam |
| FR-05 | Domain tab, TraceTimeline | Replay event nyata, before/after konsisten |
| FR-06 | Plan tab, OperatorNode | PAD, binding, open goals, causal links, urutan parsial |
| FR-07 | Summary, ConstraintRow | 8 kategori, total/daya, aturan, DAG dan status lengkap |
| FR-08 | Draft, reset | Restore/revalidasi versi, reset/undo recompute (Should) |
| FR-09 | Catalog admin | Import validasi, versi baru, data invalid dikarantina (Should) |
| FR-10 | Summary/Visualizer export | JSON/CSV sesuai run dan versi (Should) |
| NFR-03 | Semua halaman | Desktop 1280 dan mobile 390; keyboard, status teks |
| NFR-06 | ErrorState, Draft | Server gagal tidak menghapus input |

### 9.2 UI QA checklist

- [ ] Semua route dan navigasi bekerja, termasuk empty state tanpa run.
- [ ] Semua 8 slot kategori terlihat; pilihan tidak wajib berurutan.
- [ ] Foto sesuai SKU atau fallback berlabel; gambar tidak menghalangi teks/CTA.
- [ ] Status PARTIAL tidak disebut build valid/optimal; COMPLETE hanya dari engine.
- [ ] Kandidat terhapus dapat diperiksa penyebabnya, tetapi tidak dapat dipilih dari domain valid.
- [ ] Preview/jejak metrics dan graph cocok dengan run ID dan revision.
- [ ] Filter timeline dan replay tidak memodifikasi draft atau data komputasi.
- [ ] C11–C13 ditampilkan dengan scope yang benar; graph Plan tidak mengurutkan operator independen.
- [ ] Fixture Rp10 juta, Rp9,6 juta, 294 W, konflik Rp9 juta cocok dengan PRD ketika fixture dan engine tervalidasi.
- [ ] Error invalid input, katalog kosong, timeout, server error, versi stale, akses admin diuji.
- [ ] Kontras, keyboard focus, screen reader labels, dialog focus trap, reduced motion dan alt text diuji.
- [ ] Tidak ada horizontal overflow pada 390 px dan 1280 px (kecuali kanvas graph/tabel yang memang mempunyai scroll terkontrol).
- [ ] Tidak ada harga, rating, promo, logo retailer, klaim kompatibilitas, atau data performa yang dibuat-buat.
- [ ] Tampilan akhir dibandingkan dengan design.md dan PRD. Hasil pengujian aktual didokumentasikan, bukan diklaim lulus sebelum diuji.

## 10. Frontend implementation outline

```text
smart-pc-builder/
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── HomePage.tsx
│       │   ├── BuilderPage.tsx
│       │   ├── VisualizerPage.tsx
│       │   ├── SummaryPage.tsx
│       │   └── CatalogPage.tsx
│       ├── components/
│       │   ├── layout/
│       │   ├── ui/
│       │   ├── catalog/
│       │   ├── builder/
│       │   ├── visualizer/
│       │   └── summary/
│       ├── api/
│       ├── types/
│       ├── hooks/
│       └── styles/
│           └── tokens.css
└── docs/
    ├── prd/
    └── design.md
```

Urutan pengerjaan: (1) token, navigasi, komponen dasar; (2) Builder dan integrasi API; (3) CP Visualizer dan replay; (4) Summary; (5) Katalog/admin dan draft/ekspor; (6) QA responsif, aksesibilitas dan fixture. Home dapat dikembangkan paralel setelah token tersedia. Semua pilihan tata letak, palet dan UI bersifat proposal pengembangan; kesesuaian formulasi CP dengan materi kuliah tetap mengikuti keputusan asistensi dosen.

**Definition of Done:** 5 halaman dengan state yang dapat diuji, FR-01–07 lulus, tidak ada hasil CP fiktif, trace dan graph bersumber dari engine, tampilan aman pada desktop dan mobile, dan tidak memiliki algoritma AI tambahan.

## 11. Catatan perubahan

Bagian ini mengatasi teks di atas bila berbeda.

### 11.1 Disetujui pemilik proyek

| Bagian | Semula | Menjadi | Dasar |
|---|---|---|---|
| 4.2 dan 9.2, kandidat tereliminasi | Tombol Pilih nonaktif | Tetap dapat dipilih setelah peringatan; hasilnya ditentukan run berikutnya | Permintaan F4, disetujui 1 Januari 2027 |
| 4.3, Plan tab saat PARTIAL | Menampilkan node template yang belum bound | Hanya node dari API; tanpa node, tampil "Rencana belum lengkap" dan goal terbuka | Ketentuan F5: tidak membuat node, edge, atau rencana yang tidak diberikan API |
| 4.3, constraint biner C01–C10 | Edge dua arah berlabel rule ID | Node kecil berlabel rule ID yang terhubung ke kedua variabelnya | Setiap aturan dapat dipilih lewat keyboard dan menampilkan hasilnya sendiri, termasuk pasangan C01/C02 dan C03/C04. Disetujui 1 Januari 2027 |
| 4.3, kanvas mobile | Tidak diatur | Dibuka pada skala 75% dari sisi kiri; "Sesuaikan tampilan" menampilkan seluruh graph | Pada 390 px, seluruh graph sekaligus tidak terbaca. Disetujui 1 Januari 2027 |
| 4.3, label predikat causal link | Selalu tampil | Tampil saat link dipilih atau "Label predikat" diaktifkan | 53 causal link membuat label saling menimpa. Disetujui 1 Januari 2027 |

### 11.2 Diterapkan pada F6, menunggu persetujuan

| Bagian | Semula | Menjadi | Alasan |
|---|---|---|---|
| 4.4, waktu run | Ditampilkan di status utama | Tidak ditampilkan | RunResponse pada kontrak v0.1.0 tidak memiliki waktu run |
| 4.4, tombol "Ubah build" | Selalu ada | Hanya untuk run aktif; run historis memakai "Kembali ke Rakit PC" | Input run historis bukan isi Builder |
| 4.4, preview rencana | Preview partial-order plan | Jumlah operator dan link, status, goal, ancaman, serta tautan ke tab Plan | Graph lengkap sudah ada di CP Visualizer; ringkasan tidak perlu mengunduh React Flow (85 kB gzip) |
