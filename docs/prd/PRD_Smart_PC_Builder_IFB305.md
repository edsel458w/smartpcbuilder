# **PRODUCT REQUIREMENTS DOCUMENT SMART PC BUILDER** 

Sistem Perencanaan Perakitan Komputer Berbasis Web dengan Constraint Posting dan Propagasi Constraint 

#### **TUGAS BESAR KECERDASAN BUATAN (IFB305)** 

Program Sarjana Informatika Fakultas Teknologi Industri Institut Teknologi Nasional Bandung 

|**Identitas dokumen**|**Keterangan**|
|---|---|
|Versi|1.0 – rancangan untuk asistensi|
|Tanggal|31 Desember 2026|
|Penyusun|Edsel Sulthan (152024166) dan anggota kelompok|
|Dosen pengampu (sesuai RPS)|Chalifa Chazar|
|Metode AI|CP: Constraint Posting; propagasi constraint sebagai mekanisme internal|
|Platform|Website responsif, prototipe akademik lokal|
|Status|Spesifikasi usulan; belum diimplementasikan dan diuji|



Tujuan dokumen: menyepakati kebutuhan produk, model AI, kontrak teknis, pengujian dan pembagian pekerjaan sebelum pengembangan. 

SMART PC BUILDER   /   PRD v1.0 

## **1. Ringkasan dan landasan akademik** 

Smart PC Builder membantu pengguna menyusun konfigurasi PC yang kompatibel dan sesuai anggaran, sekaligus menghasilkan rencana tindakan dengan dependensi parsial. Sistem mempersempit kandidat secara berantai, menjelaskan konflik, lalu menyusun rencana perakitan tingkat konseptual setelah konfigurasi lengkap. 

### **1.1 Penegasan istilah dan metode** 

Materi “cp algorithm.pdf” halaman 1, 3–4 menyebut CP sebagai Constraint Posting (judul slide menggunakan ejaan Constrain Posting), yaitu planning non-linear dengan analisis operator, pengurutan parsial, dan variabel antaroperator. Constraint Propagation berbeda: teknik mempersempit domain nilai berdasarkan constraint. Untuk memenuhi fokus kelompok, produk menggunakan satu mekanisme CP terpadu: posting constraint urutan dan binding pada rencana parsial, disertai propagasi domain internal. Tidak ada GSP, backtracking, BFS, DFS, UCS, A*, fuzzy logic, ID3, machine learning, atau solver pencarian tambahan. 

Konfigurator tanpa operator, precondition, add/delete effect dan urutan parsial belum merupakan penerapan penuh CP versi materi. Karena itu, modul planning wajib di samping pemeriksaan kompatibilitas. Konfirmasi istilah serta ruang lingkup kepada dosen sebelum implementasi. 

### **1.2 Pemetaan terhadap RPS** 

|**Acuan**|**Keterkaitan produk dan bukti**|
|---|---|
|Sub-CPMK 4 (14%)|Planning, CSP, GSP dan CP; kelompok berfokus hanya CP. Bukti: model<br>CSP, PAD, graph urutan parsial, log propagasi, demo konflik.|
|Pertemuan 9–10|Rubrik memuat materi planning/CSP, GSP/CP dan Evaluasi 3 berupa<br>asistensi/remedial. Bawa model dan hasil pengujian prototipe.|
|CPMK 1 dan 2|Analisis masalah, penerapan konsep AI dan kerja kelompok: spesifikasi,<br>implementasi, pengujian serta pembagian peran.|
|Sub-CPMK 6 (38%)|RPS memuat integrasi beberapa konsep AI dan kerja tim; PRD ini tidak<br>mengklaim memenuhi seluruh integrasi karena tugas kelompok dibatasi CP.<br>Verifikasi penilaian dengan dosen.|



Acuan: RPS IFB305 tanggal 15 Agustus 2023, bagian SubCPMK dan tabel pembelajaran; Rubik Nilai Kecerdasan Buatan (AI), baris Sub-CPMK 4 dan 6. 

### **1.3 Peta dokumen** 

Bab 2–3: ruang lingkup dan kebutuhan. Bab 4–6: CSP, constraint, planning dan pseudocode. Bab 7–9: arsitektur, data, API, UI. Bab 10–12: pengujian, risiko, roadmap, kelengkapan dan referensi. 

IFB305  —  Informatika Itenas  |  2 

SMART PC BUILDER   /   PRD v1.0 

## **2. Tujuan, pengguna dan ruang lingkup** 

### **2.1 Permasalahan dan sasaran** 

Pengguna pemula sering kesulitan mengetahui apakah CPU, motherboard, RAM, GPU, PSU, penyimpanan, casing, dan cooler dapat digunakan bersama. Memilih satu komponen dapat mengubah validitas kandidat lain. Sistem harus menghindari kombinasi yang melanggar aturan yang dimodelkan serta memperlihatkan proses perencanaan, bukan sekadar daftar barang. 

|**Sasaran**|**Indikator penerimaan (target)**|
|---|---|
|Kompatibilitas|100% constraint aktif lulus pada konfigurasi berstatus COMPLETE; konflik<br>terdeteksi pada fixture invalid.|
|Transparansi|Seluruh eliminasi memiliki ID aturan, variabel, kondisi, nilai sebelum/sesudah,<br>dan jejak iterasi.|
|Non-linear planning|Graph tindakan memiliki link prasyarat, constraint urutan, tidak bersiklus, dan<br>goal terpenuhi.|
|Kinerja|p95 propagasi ≤ 1 detik pada 230 komponen, 30 ulangan lokal; spesifikasi<br>perangkat dicatat.|
|Penggunaan|Pengguna dapat menyelesaikan build valid, mengubah pilihan, dan<br>memulihkan konflik tanpa bantuan teknis.|



### **2.2 Persona dan user story** 

|**Peran**|**Kebutuhan**|
|---|---|
|Perakit pemula|Sebagai pengguna, saya ingin memilih komponen tanpa harus menghafal<br>seluruh aturan kompatibilitas.|
|Mahasiswa/dosen|Sebagai evaluator, saya ingin melihat PAD, urutan parsial, propagasi dan alasan<br>eliminasi.|
|Pengelola katalog|Sebagai anggota kelompok, saya ingin memperbarui data komponen beserta<br>sumbernya agar hasil dapat ditelusuri.|



### **2.3 Lingkup MVP** 

- Delapan kategori, satu SKU tiap kategori; GPU dan cooler wajib pada MVP (cooler terpisah), tanpa monitor/periferal. Harga dalam rupiah, snapshot manual; katalog lokal tervalidasi. 

- Pemilihan bebas urutan, budget, propagasi dua arah, status konflik/stabil/komplet, reset dan ubah pilihan, CP Visualizer dan ringkasan konfigurasi serta DAG tindakan konseptual. 

- Pengelolaan katalog melalui skrip seed/import dan antarmuka admin sederhana; penyimpanan draft lokal. 

### **2.4 Di luar lingkup** 

Optimasi performa/harga, benchmarking FPS, pembelian, scraping otomatis, rekomendasi personal berbasis ML, multi-GPU, multi-storage dan petunjuk pemasangan fisik terperinci. Sistem tidak menjamin kompatibilitas dunia nyata di luar data dan aturan yang tercakup. 

IFB305  —  Informatika Itenas  |  3 

SMART PC BUILDER   /   PRD v1.0 

## **3. Kebutuhan sistem** 

### **3.1 Kebutuhan fungsional** 

|**ID**|**Kebutuhan**|**Acceptance criteria**|
|---|---|---|
|FR-01|Inisialisasi katalog dan budget|Budget integer positif; domain awal semua SKU aktif dan<br>lengkap; tampil jumlah kandidat.|
|FR-02|Pilih/ubah/hapus komponen|Input SKU sesuai kategori; pilihan valid diposting sebagai<br>binding; perubahan menghitung ulang dari katalog dasar.|
|FR-03|Propagasi constraint|Jalankan constraint sampai stabil; kandidat tanpa dukungan<br>lokal atau melampaui batas bawah budget dihapus.|
|FR-04|Deteksi dan pemulihan konflik|Domain kosong atau pemeriksaan akhir gagal menghasilkan<br>CONFLICT; alasan tampil; tidak ada penggantian diam-<br>diam.|
|FR-05|Visualisasi proses|Tampilkan graph variabel, aturan, pilihan, eliminasi, iterasi,<br>dan status domain; filter dan replay trace.|
|FR-06|Rencana parsial CP|Analisis operator PAD; posting binding, link dan urutan;<br>tunjukkan langkah independen; tolak siklus/ancaman yang<br>belum teratasi.|
|FR-07|Ringkasan dan validasi|Tampilkan 8 komponen, total harga, daya estimasi, tiap<br>constraint, DAG tindakan; COMPLETE hanya setelah<br>semua lulus.|
|FR-08|Draft dan reset|Simpan budget + pilihan + katalog versi secara lokal; reset<br>mengembalikan domain awal; draft lama direvalidasi.|
|FR-09|Katalog dan import|Admin dapat melihat dan mengimpor SKU tervalidasi; data<br>tak lengkap masuk karantina; simpan sumber dan versi.|
|FR-10|Ekspor bukti|Ekspor JSON/CSV konfigurasi dan trace beserta versi<br>dataset, status dan waktu eksekusi.|



### **3.2 Prioritas** 

Must: FR-01–07. Should: FR-08–10. MVP diterima hanya jika semua Must lulus uji. Fitur kosmetik, akun pengguna dan tema tambahan tidak boleh mengurangi waktu pengembangan engine. 

### **3.3 Kebutuhan nonfungsional** 

|**ID**|**Kriteria terukur**|
|---|---|
|NFR-01|Kinerja p95 ≤ 1 detik pada 230 SKU, tanpa jaringan eksternal; jika limit terlampaui, tampil<br>ERROR, bukan STABLE.|
|NFR-02|Hasil deterministik untuk input dan versi katalog identik; urutan ID aturan/kandidat tetap.|
|NFR-03|Responsif desktop 1280 px dan mobile 390 px, navigasi keyboard, label dan indikator status<br>tidak hanya warna.|
|NFR-04|Validasi input server, query parameterized/ORM, admin lokal terlindung; tidak menyimpan<br>data sensitif.|
|NFR-05|Engine murni terpisah UI; unit test tiap aturan; README menjalankan lokal; versi katalog<br>dan aturan tercatat.|
|NFR-06|Kesalahan data dan server tampil jelas; draft tidak hilang ketika operasi gagal.|



IFB305  —  Informatika Itenas  |  4 

SMART PC BUILDER   /   PRD v1.0 

## **4. Pemodelan CSP** 

CSP = (X, D, C). X ialah kumpulan variabel komponen, D ialah domain SKU dari katalog, dan C ialah constraint yang diposting. Satu SKU dipilih untuk setiap variabel. Budget B diberikan pengguna sebagai parameter hard constraint. Setiap pilihan pengguna adalah constraint equality, Xnya = SKU. 

|**Variabel**|**Domain dan atribut minimum**|**Target SKU**|
|---|---|---|
|CPU (P)|socket, model, power_w, harga|30|
|Motherboard (M)|socket, dukungan CPU+BIOS, RAM type/max/slots, form factor,<br>storage, konektor, harga|40|
|RAM (R)|type, capacity_gb, module_count, harga|30|
|GPU (G)|length_mm, power_w, konektor, harga|30|
|PSU (U)|rated_w, form factor, konektor, harga|25|
|Storage (S)|interface, form factor, harga|25|
|Casing (K)|supported board/PSU form factor, GPU clearance, cooler clearance,<br>harga|25|
|Cooler (H)|supported sockets, height_mm, cooling_capacity_w, harga|25|
|Total|Target data usulan, bukan syarat RPS|230|



### **4.1 Keadaan dan kondisi tujuan** 

Initial state: semua domain berasal dari katalog versi aktif; budget ditentukan; belum ada binding atau pilihan pengguna. Current state: domain yang tersisa, binding pilihan, constraint aktif, dan graph rencana parsial (operator, link kausal, urutan). 

Goal state: setiap kategori bernilai tunggal, semua constraint hard lulus secara langsung, semua precondition tindakan memiliki dukungan, tidak ada ancaman link kausal atau siklus, dan rencana mengarah pada VerifiedBuild. Jika domain masih jamak, status STABLE/PARTIAL; stabil tidak berarti solusi global pasti tersedia. 

### **4.2 Graph relasi komponen** 

|**Hubungan**|**Constraint yang diposting**|
|---|---|
|CPU ↔ motherboard ↔ RAM|Socket, dukungan CPU/BIOS, tipe/kapasitas RAM dan jumlah<br>modul.|
|Motherboard ↔ storage; casing|Dukungan interface/form factor storage dan ukuran motherboard.|
|CPU ↔ cooler ↔ casing; GPU ↔<br>casing|Socket, estimasi kapasitas pendingin dan batas dimensi.|
|CPU + GPU ↔ PSU ↔<br>casing/motherboard|Daya, konektor, ukuran PSU.|
|Seluruh variabel ↔ B|Batas jumlah harga; dihitung dengan lower bound domain.|



Relasi dua arah berarti nilai dapat dieliminasi pada kedua domain; tidak menetapkan urutan pengguna harus memilih komponen. 

IFB305  —  Informatika Itenas  |  5 

SMART PC BUILDER   /   PRD v1.0 

## **5. Katalog constraint** 

Semua constraint C01–C13 merupakan hard constraint pada MVP. Nilai yang tidak diketahui tidak diasumsikan cocok; SKU dikarantina atau hasil bertanda DATA_INCOMPLETE (ERROR). 

|**ID**|**Scope**|**Aturan / predikat penerimaan**|
|---|---|---|
|C01|P,M|P.socket = M.socket.|
|C02|P,M|CPU tercantum pada daftar dukungan motherboard dan BIOS yang tersedia<br>memenuhi revisi minimum (gunakan daftar versi berurutan vendor).|
|C03|M,R|R.type = M.ram_type.|
|C04|M,R|R.capacity_gb ≤ M.max_ram_gb dan R.module_count ≤ M.ram_slots.|
|C05|M,S|Pasangan (interface, form factor) storage tercantum dalam dukungan<br>motherboard.|
|C06|M,K|M.form_factor  K.board_forms.<br>∈|
|C07|G,K|G.length_mm ≤ K.gpu_clearance_mm.|
|C08|P,H|P.socket  H.sockets dan H.cooling_capacity_w ≥ P.power_w; rating<br>∈<br>pendingin adalah proxy.|
|C09|H,K|H.height_mm ≤ K.cooler_clearance_mm.|
|C10|U,K|U.form_factor  K.psu_forms.<br>∈|
|C11|P,G,U|U.rated_w ≥ ceil(1,25 × (P.power_w + G.power_w + 50 W)). Estimasi<br>pedagogis.|
|C12|U,G,M|Kapasitas masing-masing tipe konektor PSU mencakup jumlah kebutuhan<br>GPU dan motherboard (termasuk konektor CPU).|
|C13|Seluruh X|Σ harga SKU ≤ B; harga IDR integer, nonnegatif, satu unit per kategori.|



### **5.1 Propagasi domain** 

Untuk constraint biner antara Xi dan Xj, pertahankan v dalam Di hanya bila ada setidaknya satu w dalam Dj yang memenuhi semua constraint untuk pasangan itu. Terapkan kedua arah. Untuk C11 dan C12 gunakan dukungan tuple lokal dari tiga domain terkait, bukan enumerasi seluruh konfigurasi. Lakukan revisi ulang jika suatu domain berubah. 

Untuk budget, definisikan L = Σ min harga(Di). Bila L > B, konflik. Untuk setiap kandidat v di Di, eliminasi jika harga(v) + Σ[j≠i] min harga(Dj) > B. Ini batas bawah yang aman; harga minimum antar-domain mungkin tidak kompatibel satu sama lain, sehingga bukan jaminan solusi. 

Daya dan pendingin adalah estimasi pendidikan, bukan rekomendasi keselamatan, kelistrikan, atau jaminan kompatibilitas nyata. Clearance dan konektor khusus/radiator belum dimodelkan; spesifikasi resmi tetap harus diverifikasi. 

IFB305  —  Informatika Itenas  |  6 

SMART PC BUILDER   /   PRD v1.0 

## **6. Desain CP sebagai metode planning** 

Mengacu pada materi CP halaman 3–7, rencana direpresentasikan sebagai himpunan tindakan dengan Precondition (P), Add (A), Delete (D), variabel bersama, serta ordering constraint. Tindakan di bawah bersifat konseptual (status dalam rencana), bukan instruksi perakitan fisik. 

### **6.1 Operator dan PAD** 

|**Operator**|**P (precondition)**|**A (add)**|**D (delete)**|
|---|---|---|---|
|Select(i,v)|v  Di; belum bound(i)<br>∈|bound(i,v)|unbound(i)|
|ValidateBuild|8 bound; C01–C13 lulus|compatible;<br>withinBudget|needsValidation|
|PrepareBoard|compatible; bound(P,M,R,S,H)|boardReady|boardPending|
|PrepareCase|compatible; bound(K,U)|caseReady|casePending|
|Integrate|boardReady; caseReady;<br>bound(G)|integrated|integrationPending|
|VerifyPlan|integrated; compatible;<br>withinBudget|VerifiedBuild|verificationPending|
|Invalidate|compatible; inputChanged|needsValidation|compatible;<br>withinBudget;<br>boardReady;<br>caseReady;<br>integrated;<br>VerifiedBuild|



Initial facts mencakup unbound(i), needsValidation, boardPending, casePending, integrationPending, verificationPending. Select menggunakan variabel SKU yang sama pada seluruh operator terkait. Invalidate adalah aksi perubahan draft antarrun, bukan langkah wajib pada rencana normal; pada kompilasi ulang, seluruh status pending awal dipulihkan. 

### **6.2 Partial-order plan** 

|**Tahap**|**Posting ordering constraint dan link kausal**|
|---|---|
|Sumber → Select(i,v)|Fakta domain dan binding; delapan Select tidak saling diurutkan.|
|Select(i,v) → ValidateBuild|Semua binding diperlukan; ValidateBuild menyediakan compatible dan<br>withinBudget.|
|ValidateBuild → PrepareBoard<br>/ PrepareCase|Keduanya independen; tidak menetapkan urutan di antara dua langkah<br>ini.|
|PrepareBoard / PrepareCase →<br>Integrate|Link boardReady dan caseReady; GPU binding dari Select(G,v).|
|Integrate → VerifyPlan →<br>Finish|Link integrated; link compatible dan withinBudget dari ValidateBuild;<br>goal VerifiedBuild.|



Notasi: a  b berarti a harus selesai sebelum b. Graph menyimpan edge langsung; relasi transitif≺ diperiksa untuk siklus. Tidak adanya edge antar dua langkah berarti bebas urutan secara konseptual, bukan izin pengerjaan fisik serentak. 

IFB305  —  Informatika Itenas  |  7 

SMART PC BUILDER   /   PRD v1.0 

### **6.3 Fungsi pemandu CP dan konflik** 

|**Fungsi (materi hlm. 4)**|**Implementasi dalam produk**|
|---|---|
|Step-addition|Tambahkan operator penyedia precondition yang belum dipenuhi,<br>misalnya PrepareCase untuk caseReady pada Integrate. Operator dipilih<br>melalui pemetaan predikat ke template unik, bukan pencarian alternatif.|
|Promotion|Posting urutan sebelum langkah lain untuk melindungi link, misalnya<br>ValidateBuild  PrepareBoard. Untuk ancaman nyata hanya posting<br>≺<br>posisi luar interval kausal jika feasible.|
|Declobbering (slide:<br>Delcobering)|Jika langkah pengubah draft menghapus compatible, pulihkan<br>precondition melalui ValidateBuild setelah perubahan, sebelum<br>konsumen. MVP membangun ulang rencana antarrun; demo graph<br>terkontrol memperlihatkan restorasi.|
|Simple-establishment|Bind variabel P pada SKU pilihan pengguna; jika domain singleton,<br>binding dipastikan oleh propagasi. Variabel yang sama digunakan di<br>operator terkait.|
|Separation|Larang binding yang melanggar constraint; misalnya CPU AM5 dan<br>motherboard AM4; catat eliminasi dan aturan penyebab.|



### **6.4 Diagram rencana parsial (wireframe graph)** 

START | Select(P), Select(M), ... Select(H) (delapan simpul tanpa urutan antar-simpul) | ValidateBuild /            \ PrepareBoard       PrepareCase \            / Integrate | VerifyPlan | FINISH 

Diagram menampilkan dependensi utama; implementasi juga menyimpan link compatible/withinBudget ke VerifyPlan, bound(G) ke Integrate, dan binding lain ke konsumen. Visualizer menampilkan seluruh link, dengan opsi menyembunyikan edge transitif secara visual. 

### **6.5 Aturan pemulihan** 

Jika user mengganti komponen setelah hasil COMPLETE, sesi memulai recompute dari katalog dan pilihan terbaru, membatalkan rencana/kesimpulan lama. Bila ada link terancam oleh delete effect, engine hanya menerapkan repair template yang unik dan aman: letakkan aksi penghapus di luar interval link atau tambahkan operator pemulih dengan binding sama setelah penghapusan dan sebelum konsumen. Jika repair tidak tersedia atau menciptakan siklus, tampil PLAN_CONFLICT. Tidak mencoba urutan alternatif secara otomatis. 

Batas versi ini: bukan planner domain umum; template operator dan resolusi konflik dibatasi domain perakitan PC. Fungsi pemandu harus dicatat sebagai event, bukan sekadar label UI. 

IFB305  —  Informatika Itenas  |  8 

SMART PC BUILDER   /   PRD v1.0 

### **6.6 Pseudocode engine inti** 

CP_RUN(catalog_version, B, selections): validate_request_and_catalog() D = copy(all_valid_domains(catalog_version)) post(C01..C13, B) for (i, v) in selections: assert v belongs to original D[i] post_binding(i, v); D[i] = {v}; trace(USER_BINDING) repeat: if any domain empty: return CONFLICT changed = false for rule in fixed_order(C01..C12): for i in rule.scope: for v in snapshot(D[i]): if no local support for v in rule.scope: remove v; trace(SEPARATION, rule, i, v) changed = true if D[i] empty: return CONFLICT L = sum(min_price(D[j]) for j in X) if L > B: trace(C13, L, B); return CONFLICT for i in X: for v in snapshot(D[i]): if price(v) + sum_min_price_except(i) > B: remove v; trace(SEPARATION, C13, i, v) changed = true if D[i] empty: return CONFLICT trace(iteration, domain_sizes) until not changed if any domain has more than 1 value: return PARTIAL(D, trace, partial_plan_templates) bind singletons; trace(ESTABLISHMENT) if not all_constraints_pass(bindings): return CONFLICT plan = POST_PLAN(bindings) if plan invalid: return PLAN_CONFLICT return COMPLETE(D, plan, trace) Local support: cek pasangan/tuple pada scope satu aturan; aturan yang sama-sama berlaku untuk pasangan diuji bersama. Perhitungan min harga diperbarui terhadap domain saat ini. Tidak menggunakan enumerasi seluruh build, backtracking, atau model AI tambahan. 

### **6.7 Pseudocode posting rencana** 

POST_PLAN(bindings): create START and FINISH with goal VerifiedBuild for each unmet precondition, in fixed order: choose unique producer or return PLAN_CONFLICT add operator if missing; trace(STEP_ADDITION) post producer < consumer and causal link; trace(PROMOTION) until every precondition supported by START or producer check threats; apply defined unique repair if needed if cycle, unresolved threat, or missing binding: return invalid return partial_order_plan 

IFB305  —  Informatika Itenas  |  9 

SMART PC BUILDER   /   PRD v1.0 

### **6.8 Contoh propagasi numerik (fixture ilustratif)** 

Terminasi engine: domain finite hanya menyusut. Plan dibatasi template unik dan satu repair per ancaman; siklus ditolak tanpa pencarian alternatif. 

Harga dalam ribuan rupiah; data sintetis untuk uji algoritma, bukan harga atau spesifikasi produk aktual. Budget B = 10.000. Semua aturan lain diasumsikan lulus untuk fixture. 

|**Kategori**|**Kandidat (harga dan atribut ringkas)**||
|---|---|---|
|CPU|P1 AM4 (1.200; 65 W); P2 AM5 (2.400; 65 W)||
|Motherboard|M1 AM4 DDR4 (1.100); M2 AM5 DDR5 (1.800)||
|RAM|R1 DDR4 (500); R2 DDR5 (900)||
|GPU|G1 (2.500; 120 W); G2 (4.500; 220 W)||
|PSU|U1 (600; 450 W); U2 (900; 650 W)||
|Storage|S1 (600)||
|Casing|K1 (500)||
|Cooler|H1 (300; kedua socket didukung)||
|**Langkah**|**Domain berubah**|**Jumlah**<br>**nilai**|
|0. Domain awal|2+2+2+2+2+1+1+1|13|
|1. User memilih P2|P1 dihapus oleh binding|12|
|2. C01 CPU–MB|M1 tanpa dukungan; M2 tersisa|11|
|3. C03 MB–RAM|R1 tanpa dukungan; R2 tersisa|10|
|4. C13 budget|G2: 2.400+1.800+900+4.500+600+600+500+300 = 11.600 ><br>10.000; hapus G2|9|
|5. Fixed point|U1 dan U2 tetap valid untuk G1; status PARTIAL|9|
|6. User pilih U1|U2 dihapus; semua singleton, validasi|8|



Total konfigurasi akhir = 2.400 + 1.800 + 900 + 2.500 + 600 + 600 + 500 + 300 = 9.600 (Rp9.600.000). Sisa budget Rp400.000. Estimasi kebutuhan PSU = ceil(1,25 × (65 + 120 + 50)) = 294 W; U1 memenuhi 450 W. 

Reduksi propagasi sebelum pemilihan U1 = (12 − 9)/12 × 100% = 25%. Reduksi gabungan seluruh perubahan = (13 − 8)/13 × 100% ≈ 38,46%. Bila budget berubah ke Rp9.000.000, lower bound konfigurasi P2 minimal Rp9.600.000, maka konflik. Perubahan budget menghitung ulang dari katalog, bukan meneruskan domain terpangkas. 

Urutan log disederhanakan untuk presentasi. Pada engine nyata, aturan dapat diterapkan dalam beberapa pass; hasil akhir semestinya sama untuk fixture ini. 

IFB305  —  Informatika Itenas  |  10 

SMART PC BUILDER   /   PRD v1.0 

## **7. Arsitektur teknis dan struktur proyek** 

|**Lapisan**|**Tanggung jawab dan pilihan teknologi**|
|---|---|
|Frontend|React + TypeScript + Tailwind CSS; state konfigurasi, daftar domain, graph,<br>replay log, form budget; React Flow untuk rendering graph.|
|REST API|Python FastAPI dan Pydantic; validasi request/response, load katalog, panggil<br>CP engine, simpan metadata run.|
|Core CP Engine|Python murni; model domain, predicate registry, propagation, operator PAD,<br>partial-order posting, trace, pemeriksaan final. Tidak memakai solver AI<br>eksternal.|
|Data|SQLite + SQLAlchemy (ORM); katalog versi, spesifikasi, rules, data build dan<br>trace; seed dari CSV/JSON.|
|Testing & version<br>control|Pytest, fixture sintetis, pengujian endpoint dan UI, GitHub; jalankan dengan<br>README lokal.|



### **7.1 Alur komunikasi** 

Pengguna -> React UI -> REST API -> layanan katalog SQLite | 

v CP Engine (pure) domain -> posting -> propagasi -> partial plan | status + trace + hasil | v 

API -> UI/Visualizer 

Backend adalah sumber kebenaran validitas. Frontend tidak menyimpan logika AI yang berbeda. Setiap perubahan meneruskan seluruh pilihan terkini, budget dan versi katalog ke engine; respons berasal dari satu snapshot. Request lama diabaikan jika revision client berbeda. 

### **7.2 Struktur repositori usulan** 

smart-pc-builder/ frontend/src/{pages,components,api,types}/ backend/app/{main,schemas,routers,services}/ backend/app/cp/{domains,rules,propagate,operators,plan,trace}.py backend/app/db/{models,repository,seed}.py data/{catalog.json,fixtures,sources.csv} tests/{test_rules,test_propagation,test_plan,test_api}.py docs/{prd,model_csp,testing,demo}/ README.md, requirements.txt, .env.example 

### **7.3 Prinsip engineering** 

Gunakan evaluator aturan terdaftar berdasarkan ID, bukan ekspresi yang dieksekusi dari input pengguna. Engine menerima koleksi immutable/copy, tidak menulis langsung ke DB. Trace menyertakan run_id, nomor event, iterasi, jenis event, constraint ID, entity ID, alasan dan domain sebelum/sesudah; waktu pengukuran bukan bagian hasil deterministik. 

IFB305  —  Informatika Itenas  |  11 

SMART PC BUILDER   /   PRD v1.0 

## **8. Desain data dan pengelolaan katalog** 

|**Entitas**|**Kolom utama dan relasi**|
|---|---|
|catalog_versions|id PK, created_at, label, active; snapshot versi immutable.|
|components|id PK, version_id FK, category, sku, name, brand, price_idr INTEGER,<br>specs_json, source_url, checked_at, active; UNIQUE(version_id, sku).|
|cpu_support|version_id FK, board_id FK, cpu_id FK, min_bios_rank, available_bios_rank;<br>PK gabungan; hanya ID pada versi sama.|
|constraint_rules|rule_id PK + rules_version (PK gabungan), name, scope_json, params_json,<br>severity, description; evaluator dipetakan di kode.|
|builds|id PK, version_id FK, rules_version, budget_idr, selections_json, revision,<br>status, created_at.|
|cp_runs|id PK, build_id FK nullable, version_id FK, rules_version, input_json, status,<br>duration_ms, iterations, result_json.|
|cp_events|run_id FK, seq, pass_no, event_type, rule_id nullable, variable, value_id<br>nullable, before_count, after_count, reason_json; PK(run_id,seq).|



Relasi: catalog_versions 1:N components dan builds; components dihubungkan tabel cpu_support untuk dukungan CPU. Builds 1:N cp_runs; cp_runs 1:N cp_events. Data graph (nodes, causal_links, order_edges, open_goals) disimpan sebagai JSON pada result_json. 

### **8.1 Contoh record dan tipe data** 

{ 

"sku":"DEMO-P2", "category":"CPU", "name":"CPU AM5 Demo", 

- "price_idr":2400000, "specs":{"socket":"AM5","power_w":65}, 

- "source_url":null, "synthetic":true 

} 

Data produksi harus punya sumber resmi vendor untuk spesifikasi, sumber harga dengan tanggal snapshot, serta unit yang seragam: W, mm, GB, IDR. Record fixture ditandai sintetis dan hanya tersedia pada katalog demo. 

### **8.2 Validasi dan kualitas data** 

- Import CSV/JSON memetakan nama field, tipe angka, unit, enum kategori/socket/form factor dan daftar konektor. Tolak harga negatif, ID ganda, nilai wajib null, dimensi tidak positif, dangling ID, atau enum tidak dikenal. 

- Simpan spesifikasi clearance untuk SKU yang tepat; jangan menyimpulkan CPU support dari socket saja. BIOS dan rating daya harus memiliki rujukan atau ditandai tidak diverifikasi. 

- Target awal 10 SKU per kategori (80 SKU) untuk MVP uji; target diperluas 230 SKU bila tersedia. Jangan membuat data nyata fiktif; contoh fixture dipisahkan dari katalog aktual. 

- Setiap import berhasil menghasilkan versi baru. Draft versi lama dapat dibuka dengan versi aslinya atau dimigrasi eksplisit dan direvalidasi. 

IFB305  —  Informatika Itenas  |  12 

SMART PC BUILDER   /   PRD v1.0 

## **9. Kontrak API dan rancangan antarmuka** 

### **9.1 Endpoint REST (prefix /api/v1)** 

|**Metode & path**|**Input / output utama**|
|---|---|
|GET /catalog/versions|Daftar versi aktif/tersedia dan waktu snapshot.|
|GET /components|query version, category, q, page, limit; list SKU dan atribut (filter<br>tampilan bukan AI).|
|POST /cp/runs|Body version, budget_idr, selections, revision; status, domains,<br>trace/run_id, plan, metrics, conflict.|
|GET /cp/runs/{id}|Ambil hasil run dan graph lengkap; 404 jika tidak ada.|
|GET /cp/runs/{id}/events|Query offset, limit; log eliminasi dan posting urutan.|
|POST /builds|Simpan draft dan referensi run; server memvalidasi ulang versi dan<br>pilihan.|
|GET /builds/{id}|Baca draft, revision, status, katalog dan ringkasan; 404 jika tak ada.|
|POST /admin/catalog/import|Admin lokal; payload data tervalidasi, daftar error baris, version<br>baru jika sukses.|



### **9.2 Contoh request dan respons** 

POST /api/v1/cp/runs 

{"version":"demo-1","budget_idr":10000000, "selections":{"CPU":"DEMO-P2"},"revision":1} 

##### HTTP 200 

{"run_id":"r1","revision":1,"status":"PARTIAL", "domains":{"CPU":["DEMO-P2"],"MB":["DEMO-M2"], "RAM":["DEMO-R2"],"GPU":["DEMO-G1"],"PSU":["DEMO-U1","DEMO-U2"], "STORAGE":["DEMO-S1"],"CASE":["DEMO-K1"],"COOLER":["DEMO-H1"]}, "metrics":{"initial":13,"after_binding":12,"remaining":9, "propagation_reduction_pct":25.0}, "plan":{"status":"UNBOUND","complete":false}, "conflict":null,"events_url":"/api/v1/cp/runs/r1/events"} Contoh potongan respons fixture; implementasi juga mengirim duration_ms, iterations, rules_version dan daftar open goals. Status PARTIAL tidak menghasilkan klaim build valid lengkap. 

HTTP 200 untuk hasil CONFLICT/PARTIAL/COMPLETE/PLAN_CONFLICT yang merupakan hasil domain. 422 untuk input malformed, budget tidak valid atau SKU salah kategori; 404 versi/run tidak ada; 401/403 admin; 409 versi import konflik; 500/503 error layanan. Jangan mengubah pilihan pengguna pada respons konflik. API membatasi ukuran input dan pagination. 

IFB305  —  Informatika Itenas  |  13 

SMART PC BUILDER   /   PRD v1.0 

### **9.3 Rancangan UI/UX dan alur penggunaan** 

|**Halaman**|**Konten dan interaksi**|
|---|---|
|Home (/)|Penjelasan singkat produk dan tombol Mulai Merakit.|
|Builder (/builder)|Budget, 8 slot kategori, katalog kandidat, harga sementara, budget bound,<br>pilihan, status kompatibilitas, alasan eliminasi; pilih, ubah, hapus, reset.|
|CP Visualizer<br>(/visualizer)|Tab Domain dan Plan, graph, timeline event, filter aturan,<br>prev/next/play/pause, detail PAD, link kausal, binding dan urutan.|
|Summary (/summary)|Rangkuman status, SKU terpilih, harga, daya estimasi, daftar lulus/gagal,<br>rencana parsial, tombol ekspor.|
|Catalog (/catalog)|Daftar data dengan sumber dan tanggal verifikasi; admin import dan audit<br>data.|



### **9.4 Wireframe halaman Builder (desktop)** 

|**Navigasi**|**Budget dan ringkasan**|**Kandidat kategori aktif**|
|---|---|---|
|Smart PC Builder<br>Builder<br>CP Visualizer<br>Summary<br>Catalog|Budget Rp10.000.000<br>Batas bawah Rp9.600.000<br>Status: PARTIAL<br>Tampilkan konflik|PSU (2 kandidat)<br>U1 — 450 W — Rp600.000<br>U2 — 650 W — Rp900.000<br>[Pilih]|
|8 slot komponen<br>CPU: P2|Domain awal: 13||
|MB: M2|Setelah binding: 12|Eliminasi: G2|
|RAM: R2<br>GPU: G1<br>PSU: belum<br>S, K, H: singleton|Tersisa: 9<br>Reduksi CP: 25%<br>[Lihat propagasi]|C13 — batas bawah melebihi budget<br>[Lihat detail aturan]|
|Reset / ubah pilihan|Lanjut ke Summary (setelah<br>lengkap)|Daftar dapat difilter; kandidat dieliminasi<br>dapat dilihat.|



### **9.5 Desain visual** 

Usulan tampilan dark modern: latar #101820, panel #1C2C38, teks #F0F5F8, aksen teal #4DDBC2. Status menggunakan teks dan ikon (ok/konflik/belum pasti), bukan warna saja. Pada mobile, ringkasan budget sticky dan panel kandidat di bawah slot; graph dapat digeser/zoom dengan alternatif tabel aksesibel. 

### **9.6 Alur pengguna** 

Set budget → pilih kategori mana saja → kirim run → lihat hasil dan eliminasi → jika konflik, ubah budget/pilihan secara eksplisit → jika PARTIAL, pilih kandidat tersisa → jika COMPLETE, tampilkan ringkasan, graph rencana dan ekspor. Reset atau undo memulai run baru; perubahan tidak menimpa trace lama. 

IFB305  —  Informatika Itenas  |  14 

SMART PC BUILDER   /   PRD v1.0 

## **9.7 Spesifikasi CP Visualizer** 

Visualizer adalah fitur inti demonstrasi akademik. Ia membaca event aktual dari engine, bukan animasi simulasi yang terpisah. Seluruh nilai yang diperlihatkan harus cocok dengan response domain dan run_id. 

|**Area**|**Data dan interaksi**|
|---|---|
|Tab Domain|Node = kategori; jumlah kandidat awal/sekarang; edge = aturan biner; node<br>constraint global untuk daya, konektor, budget. Klik node untuk kandidat bertahan<br>dan terhapus.|
|Tab Plan|Node = operator, Start/Finish; edge = ordering dan causal link dengan label<br>predikat; tampilkan P/A/D, binding, open goals, ancaman dan repair. Node<br>independen tidak dipaksa berurutan.|
|Timeline|Event berurutan: INIT, POST_CONSTRAINT, USER_BINDING, SEPARATION,<br>PASS_END, STEP_ADDITION, ESTABLISHMENT, PROMOTION,<br>THREAT/REPAIR, RESULT.|
|Replay|Tombol sebelumnya/berikutnya, play/pause, ke awal/akhir; snapshot disusun dari<br>log dan domain awal. Filter event tidak mengubah state komputasi.|
|Panel penjelasan|Rule ID, scope, nilai yang dihapus, atribut yang bentrok, dukungan yang tidak<br>ditemukan atau lower bound; tampilkan before/after.|
|Metrik|Jumlah domain awal, setelah binding, tersisa, iterasi, waktu eksekusi, status,<br>constraint pass/unknown/fail. Tampilkan unit dan definisi metrik.|



### **Wireframe Visualizer** 

|**Panel graph**|**Panel detail**|
|---|---|
|Domain tab: CPU — C01 — MB — C03 — RAM<br>GPU — C07 — CASE<br>Seluruh kategori — C13 — Budget|Iterasi 1, event C03<br>RAM: R1 DDR4 dihapus<br>Sebelum: 2 / Sesudah: 1<br>Alasan: M2 hanya mendukung DDR5|
|Plan tab: ValidateBuild → PrepareBoard &<br>PrepareCase → Integrate → VerifyPlan|Operator: PrepareBoard<br>P: compatible, bound(...)<br>A: boardReady<br>D: boardPending<br>Ordering: ValidateBuild  PrepareBoard<br>≺|
|Timeline: [Awal] [Sebelum] [Play/Pause] [Berikut]<br>[Akhir]|Status PARTIAL / COMPLETE / CONFLICT<br>Run, versi katalog dan waktu eksekusi|



Saat PARTIAL, graph menandai operator template sebagai belum bound dan open goals. Label goal VerifiedBuild hanya menjadi tercapai pada rencana COMPLETE. Ketika konflik ditemukan, error menampilkan penyebab yang terdeteksi, bukan klaim minimal conflict set. 

IFB305  —  Informatika Itenas  |  15 

SMART PC BUILDER   /   PRD v1.0 

## **10. Pengujian dan kriteria penerimaan** 

### **10.1 Skenario uji fungsional** 

|**ID**|**Kasus uji / input**|**Expected result**|
|---|---|---|
|T01|P2 AM5 pada fixture 6.8|M1 dan R1 hilang; G2 hilang pada budget 10<br>jt; domain 9.|
|T02|P2 dan M1 dipilih langsung|CONFLICT (C01); domain kosong; pilihan<br>tetap tercatat.|
|T03|M2 dipilih dahulu|CPU AM4 dan RAM DDR4 hilang; propagasi<br>dua arah.|
|T04|Budget 9 jt + P2|CONFLICT C13 (minimum > budget).|
|T05|Fixture P2, U1; budget 10 jt|COMPLETE; total Rp9,6 jt, daya 294 W,<br>DAG valid.|
|T06|GPU 220 W, CPU 65 W, PSU 400 W|C11 gagal: kebutuhan ceil(1,25 × 335)=419<br>W.|
|T07|GPU panjang 330 mm, casing 300 mm|C07 gagal; sumber eliminasi tercatat.|
|T08|CPU tak didukung BIOS; RAM melebihi<br>kapasitas|C02 dan C04 diuji terpisah; masing-masing<br>kandidat dieliminasi.|
|T09|Konektor GPU + MB melebihi kapasitas PSU|C12 gagal; kasus batas sama dengan kapasitas<br>lulus.|
|T10|Ubah P2 menjadi P1 atau hapus pilihan|Domain kembali dihitung dari katalog;<br>kandidat yang sebelumnya hilang bisa kembali<br>jika didukung.|
|T11|Dua domain masih jamak setelah stabil|PARTIAL; tidak mengklaim konfigurasi<br>optimal/pasti ada.|
|T12|Plan fixture valid dan graph tanpa siklus|PrepareBoard/PrepareCase bebas urutan;<br>semua link tersedia; goal tercapai.|
|T13|Tambahkan edge siklus atau delete threat|Tolak edge; PLAN_CONFLICT bila repair tak<br>tersedia; demo repair ValidateBuild sesudah<br>Invalidate.|
|T14|SKU salah kategori/atribut null/import salah|HTTP 422 atau DATA_INCOMPLETE; tidak<br>mengklaim kompatibel.|
|T15|Replay/ekspor trace dan reset|Kandidat/angka sesuai event; ekspor versi dan<br>status; reset memulai run baru.|



Tambahkan unit test masing-masing C01–C13 (valid, invalid, batas, data hilang), binding, fixed point, dan plan. Uji API untuk 200, 422, 404, 403; uji tampilan desktop/mobile serta keyboard. Semua hasil di atas adalah expected result, bukan hasil eksperimen. 

IFB305  —  Informatika Itenas  |  16 

SMART PC BUILDER   /   PRD v1.0 

## **10.2 Evaluasi algoritma** 

|**Metrik**|**Rumus/metode dan target**|
|---|---|
|Constraint Satisfaction Rate|Jumlah aturan lulus / jumlah aturan aktif × 100%; hanya konfigurasi<br>lengkap. Target 100% untuk COMPLETE.|
|Domain Reduction Rate|(N_after_binding − N_final) / N_after_binding × 100%; khusus eliminasi<br>CP pada run, bukan pilihan user. Jika denominator 0, N/A.|
|End-to-end reduction|(N_initial − N_final) / N_initial × 100%; termasuk binding; laporkan<br>terpisah.|
|Conflict detection|TP/(TP+FN) untuk fixture konflik yang jelas; target 100% pada suite<br>yang dimodelkan; bukan jaminan semua infeasibility global terdeteksi.|
|Plan validity|Jumlah plan yang semua precondition/goal, link dan urutan lulus / plan<br>lengkap yang diuji; target 100%.|
|Execution time|perf_counter, median dan p95 dari 30 ulangan setelah 3 warm-up, catat<br>CPU/RAM, versi Python, ukuran katalog; target p95 ≤1 s untuk 230<br>SKU.|
|Iterations|Satu iterasi = satu pass aturan lengkap; termasuk pass terakhir tanpa<br>perubahan; ukur jumlah eliminasi dan waktu.|
|Trace completeness|Eliminasi dengan metadata aturan dan kondisi yang valid / seluruh<br>eliminasi; target 100%.|



### **10.3 Metodologi pengujian** 

- Gunakan fixture kecil dengan expected result hitungan manual (Bab 6.8) dan katalog 80/150/230 SKU jika data nyata tersedia; data sintetis untuk stress test diberi label. 

- Uji kombinasi normal, konflik sengaja, budget batas tepat, perubahan berulang, domain kosong awal, serta kandidat lokal yang tidak menjamin solusi global. 

- Uji determinisme (abaikan run_id, durasi dan timestamp); uji idempotensi untuk input dan versi sama. Controller/API harus menolak response kedaluwarsa pada revision berbeda. 

- Untuk fixture kecil saja, buat oracle tabel kombinasi valid secara manual atau enumerasi offline khusus pengujian (bukan runtime/AI sistem) guna memastikan tidak ada solusi valid yang terpangkas. 

- Catat bukti: test ID, versi dataset, expected, actual, pass/fail, screenshot/log, perangkat pengujian, commit hash. 

### **10.4 Gate rilis** 

Seluruh FR Must lulus; semua aturan punya unit test; tidak ada COMPLETE palsu dalam suite; graph dan trace benar; aplikasi dapat diinstal dari README; demo sukses, konflik dan perubahan input berjalan; bug kritis nol. Target performa dan usability dilaporkan aktual, termasuk kegagalan apabila ada. 

IFB305  —  Informatika Itenas  |  17 

SMART PC BUILDER   /   PRD v1.0 

## **11. Batasan, risiko dan mitigasi** 

|**Risiko / batasan**|**Mitigasi**|
|---|---|
|CP stabil tetapi belum mampu<br>menetapkan semua variabel|Tampilkan PARTIAL; user memilih kandidat. Jangan<br>menambahkan algoritma pencarian atau auto-random pick.|
|Constraint lokal tidak menjamin<br>konsistensi global|Validasi penuh setelah singleton; nyatakan konflik yang ditemukan<br>dan jangan menyamakan fixed point dengan solvabilitas.|
|CP materi adalah Constraint Posting|PAD, link kausal, partial ordering, binding dan fungsi pemandu<br>wajib; asistensikan terminologi kepada dosen.|
|Data spesifikasi salah atau usang|Verifikasi SKU, BIOS, dimensi, harga dan sumber; versi katalog;<br>karantina data kurang lengkap.|
|Daya/thermal/clearance terlalu<br>sederhana|Tandai estimasi dan faktor asumsi; fitur PC nyata bergantung pada<br>manual vendor dan konfigurasi spesifik.|
|Ledakan tuple lokal pada aturan<br>ternary|Batasi katalog, evaluasi per-rule, caching dukungan bila perlu; ukur<br>waktu. Timeout dilaporkan ERROR.|
|Scope membesar / tugas integrasi AI<br>berbeda|Pertahankan CP saja sesuai pembagian kelompok; minta<br>persetujuan dosen bila rubrik meminta integrasi.|
|Konflik pada plan tidak punya<br>repair unik|PLAN_CONFLICT dengan alasan; gunakan pengguna untuk revisi.<br>Tidak melakukan pencarian urutan alternatif.|



### **11.1 Asumsi produk** 

Satu unit per kategori; harga snapshot rupiah dan tidak mencakup ongkos kirim; kapasitas pendingin dan daya memakai proxy data katalog. Tidak mencakup perakitan fisik, tegangan/pemasangan listrik, atau diagnosis hardware. Estimasi target bukan kewajiban resmi RPS. 

### **11.2 Keputusan terbuka untuk asistensi** 

- Pastikan dosen menerima adaptasi Constraint Posting dengan propagasi domain internal sebagai satu metode, dan apakah semua lima fungsi pemandu wajib didemonstrasikan. 

- Konfirmasi apakah output planning konseptual cukup, jumlah jenis constraint dan dataset minimal, serta format penilaian/presentasi yang diminta. 

- Sepakati periode snapshot harga dan sumber data resmi; identitas semua anggota, peran, tanggal milestone, dan versi stack diputuskan kelompok. 

IFB305  —  Informatika Itenas  |  18 

SMART PC BUILDER   /   PRD v1.0 

## **12. Roadmap pengembangan dan deliverables** 

Rencana relatif enam minggu kerja; sesuaikan kalender asistensi nyata. Peran di bawah bersifat usulan untuk dibagi menurut jumlah anggota kelompok. 

|**Tahap**|**Aktivitas / penanggung jawab**|**Output dan exit gate**|
|---|---|---|
|M1 (minggu 1)|Analisis / seluruh tim|PRD, CSP, PAD, graph, validasi topik<br>dosen.|
|M2 (minggu 2)|Data engineer / analis|Katalog fixture + minimal 80 SKU<br>terverifikasi, skema SQLite, sumber.|
|M3 (minggu 3)|AI engineer|Constraint registry, propagator, planning<br>PAD, trace; unit test fixture lulus.|
|M4 (minggu 4)|Backend + frontend|REST API, builder, halaman katalog, state<br>revision; integrasi berjalan.|
|M5 (minggu 5)|Frontend + AI engineer|CP Visualizer, partial order graph, trace<br>replay, summary; demo sukses/konflik.|
|M6 (minggu 6)|QA + dokumentasi / seluruh tim|Uji 13 aturan dan acceptance criteria,<br>metrik aktual, perbaikan, README,<br>laporan dan presentasi.|



### **12.1 Deliverables akhir** 

- Kode sumber website, CP engine, backend, frontend dan skema database; README instalasi lokal dan data seed. 

- Dataset katalog beserta sumber; fixture sintetis, daftar aturan dan representasi CSP/PAD; graph plan serta jejak event. 

- Dokumen laporan dan hasil pengujian aktual, tabel metrik, screenshot visualizer, rekaman/demo kasus valid dan konflik; slide presentasi. 

- Catatan kontribusi anggota dan log commit; tidak mengklaim tugas telah selesai sebelum pengujian. 

### **12.2 Skenario presentasi** 

Mulai dari 13 kandidat pada fixture, pilih CPU AM5, tampilkan C01/C03 dan C13, tunjukkan 9 kandidat tersisa. Pilih PSU U1, verifikasi total Rp9,6 juta, lalu buka graph PrepareBoard dan PrepareCase yang tidak saling diurutkan. Perlihatkan PAD, binding dan trace posting. Turunkan budget ke Rp9 juta untuk konflik dan ubah kembali guna memulihkan melalui recompute. 

### **Referensi proyek** 

[1] Chalifa Chazar, “Constrain Posting (CP)”, materi kuliah IFB305, cp algorithm.pdf, hlm. 1, 3 –7, 13, 16. Acuan istilah, planning non-linear, fungsi pemandu, PAD dan contoh pengurutan. 

[2] Institut Teknologi Nasional, Rencana Pembelajaran Semester IFB305 Kecerdasan Buatan, 15 Agustus 2023; bagian CPMK, SubCPMK 4 dan 6, bahan kajian dan tabel pembelajaran. 

[3] Rubik Nilai Kecerdasan Buatan (AI).xlsx – Sub-CPMK-Sistem.pdf, bagian Sub-CPMK 4 dan 6, pertemuan 9–10 dan 13–16. 

Materi GSP tidak dipakai sebagai metode implementasi. Rancangan teknis, angka target, fixture, pilihan stack, dan pembagian tugas dalam dokumen ini merupakan usulan pengembangan kelompok, bukan spesifikasi resmi dosen. 

IFB305  —  Informatika Itenas  |  19 

