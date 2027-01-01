# Smart PC Builder — API Contract

**IFB305 Kecerdasan Buatan · Teknik Informatika · Itenas**  
**Versi:** 0.1.0 — usulan kontrak untuk review tim frontend dan backend  
**Frontend:** React.js + TypeScript + Vite (SPA)  
**Backend:** belum ditentukan; kontrak ini tidak mengunci bahasa, framework, database, atau penyedia hosting.  
**Referensi internal:** PRD_Smart_PC_Builder_IFB305.docx (§6, §9), design.md, frontend-spec.md (§5, §7–10), materi CP dan RPS IFB305.

## 1. Tujuan dan batas tanggung jawab

REST API dengan JSON menjadi batas integrasi antartim. Frontend bisa dikerjakan memakai fixture sambil backend memilih stack. Semua nama field dan contoh di bawah merupakan proposal teknis hingga disetujui kedua tim; delapan rute mengikuti PRD.

- React bertugas menampilkan katalog, mengirim pilihan pengguna dan anggaran, menampilkan domain, status, metrik serta jejak CP dan rencana.
- Backend menjadi satu-satunya sumber kebenaran untuk Constraint Posting (CP, sesuai terminologi materi kuliah) termasuk constraint propagation, pemeriksaan constraint, konflik dan pembentukan/validasi rencana sesuai PRD.
- Tidak menambahkan algoritma AI lain, pencarian kombinasi, backtracking, ranking AI, optimasi, model ML, atau GSP. Frontend tidak menghitung ulang CP, mengisi pilihan yang belum dipilih, ataupun memperbaiki plan.
- Fixture hanya memutar hasil skenario yang tercatat; bukan solver alternatif atau bukti algoritma telah dijalankan.
- Konsistensi lokal (validasi tipe, format IDR, keterkaitan ID, state UI) bukan algoritma AI tambahan.

## 2. Transport dan konvensi

| Aspek | Kontrak |
|---|---|
| Base path | `/api/v1` |
| Format | JSON UTF-8; request body `Content-Type: application/json` |
| Field wire | snake_case; enum uppercase; mapper ke camelCase untuk UI jika dibutuhkan |
| ID | String opaque yang stabil; jangan menebak format atau mengurai ID |
| Uang | Integer IDR nonnegatif, anggaran > 0; maksimum JavaScript safe integer, semua penjumlahan harus tetap aman |
| Waktu | ISO 8601 UTC (datetime dengan Z); durasi ms bila benar-benar diukur |
| Katalog | Snapshot immutable dengan `version`; perubahan data menghasilkan versi baru |
| Constraint | `rules_version` mengidentifikasi aturan yang dipakai pada run |
| Pagination | Katalog page mulai 1, event offset mulai 0 |
| Kesalahan | HTTP status non-2xx + error envelope; konflik CP yang berhasil dihitung tetap HTTP 200 |
| Field opsional | Diizinkan hanya jika tercatat opsional; null berarti belum tersedia/tidak relevan, bukan nol |
| Evolusi | Field tambahan kompatibel; perubahan breaking memerlukan versi API baru dan persetujuan tim |

HTTP 200 tidak selalu berarti konfigurasi valid. Status bisnis harus dibaca. Endpoint GET bebas efek mutasi; POST dapat membuat resource baru. Tidak ada kebutuhan WebSocket/SSE untuk MVP; event dibaca dengan HTTP setelah run selesai.

## 3. Rute dan prioritas

| Method & path (relatif terhadap /api/v1) | Fungsi | Prioritas | Sukses |
|---|---|---|---|
| GET /catalog/versions | Daftar versi katalog | Must | 200 |
| GET /components | Katalog komponen | Must | 200 |
| POST /cp/runs | Jalankan CP atas snapshot input | Must | 200 |
| GET /cp/runs/{id} | Baca hasil run immutable | Must | 200 |
| GET /cp/runs/{id}/events | Baca log CP/plan | Must | 200 |
| POST /builds | Simpan build dengan referensi run | Should | 201 |
| GET /builds/{id} | Baca build tersimpan | Should | 200 |
| POST /admin/catalog/import | Impor snapshot katalog baru | Should | 201 |

Tidak ada rute login, rekomendasi otomatis, checkout, atau pembayaran dalam MVP. Untuk detail produk, gunakan record katalog yang dimuat dari GET /components; pencarian SKU melalui q didukung.

## 4. Domain dan constraint

### 4.1 Variabel

| Key | Simbol | Komponen |
|---|---|---|
| CPU | P | Processor |
| MB | M | Motherboard |
| RAM | R | Memory |
| GPU | G | Graphics card |
| PSU | U | Power supply |
| STORAGE | S | SSD/HDD |
| CASE | K | Casing |
| COOLER | H | CPU cooler |

Satu SKU per kategori; domain berupa daftar kandidat SKU unik. Kedelapan key wajib ada pada snapshot domain, termasuk domain kosong. `selections` hanya pilihan eksplisit pengguna, bukan seluruh domain singleton. SKU inferensi tidak otomatis ditulis ke selections.

### 4.2 Constraint registry (sesuai PRD)

| ID | Scope | Kondisi |
|---|---|---|
| C01 | CPU, MB | Socket sama |
| C02 | CPU, MB | CPU didukung motherboard/BIOS berdasarkan data katalog |
| C03 | MB, RAM | Tipe RAM cocok |
| C04 | MB, RAM | Kapasitas dan jumlah modul sesuai slot/batas board |
| C05 | MB, STORAGE | Interface dan form factor storage didukung |
| C06 | MB, CASE | Form factor motherboard didukung casing |
| C07 | GPU, CASE | Panjang GPU tidak melebihi clearance |
| C08 | CPU, COOLER | Socket sesuai dan kapasitas cooler memenuhi estimasi kebutuhan CPU |
| C09 | COOLER, CASE | Tinggi cooler tidak melebihi clearance |
| C10 | PSU, CASE | Form factor PSU didukung casing |
| C11 | CPU, GPU, PSU | Rating PSU ≥ ceil(1.25 × (CPU W + GPU W + 50)) |
| C12 | PSU, GPU, MB | Jumlah/jenis konektor PSU mencukupi kebutuhan GPU dan motherboard |
| C13 | Semua 8 kategori | Total harga satu SKU per kategori ≤ budget_idr |

Budget menjadi parameter tetap, bukan kategori kesembilan. C13 dapat menyingkirkan kandidat apabila harga kandidat ditambah minimum harga kategori lainnya sudah melampaui budget. Lower bound bukan harga build final atau solusi optimal. Formula/aturan detail dan kelengkapan atribut merujuk PRD; data tidak diketahui tidak boleh dianggap kompatibel.

## 5. DTO TypeScript (wire format)

Simpan model kontrak di frontend, mis. `src/types/api.ts`, setelah tim menyetujuinya. Semua payload jaringan bertipe unknown sebelum lolos validasi runtime (mis. Zod), bukan type assertion paksa.

```ts
export const CATEGORIES = [
  "CPU", "MB", "RAM", "GPU", "PSU", "STORAGE", "CASE", "COOLER"
] as const;
export type Category = typeof CATEGORIES[number];
export type SKU = string;
export type Selections = Partial<Record<Category, SKU>>;
export type Domains = Record<Category, SKU[]>;
export type RuleId =
  | "C01" | "C02" | "C03" | "C04" | "C05" | "C06" | "C07"
  | "C08" | "C09" | "C10" | "C11" | "C12" | "C13";
export type RuleState = "PASS" | "FAIL" | "UNKNOWN";
export type RunStatus = "PARTIAL" | "COMPLETE" | "CONFLICT"
  | "PLAN_CONFLICT" | "DATA_INCOMPLETE";
export interface CatalogVersion {
  version: string;
  label: string;
  created_at: string;
  synthetic: boolean;
  component_count: number;
}
export interface CatalogVersionsResponse {
  items: CatalogVersion[];
  default_version: string | null;
}
export interface ComponentRecord {
  sku: SKU;
  category: Category;
  name: string;
  brand?: string;
  price_idr: number;
  specs: Record<string, unknown>;
  source_url?: string | null;
  checked_at?: string | null;
  image_url?: string | null;
  synthetic: boolean;
}
export interface ComponentPage {
  version: string;
  items: ComponentRecord[];
  page: number;
  limit: number;
  total: number;
}
export interface RunRequest {
  version: string;
  budget_idr: number;
  selections: Selections;
  revision: number;
}
export interface RunMetrics {
  initial: number;
  after_binding: number;
  remaining: number;
  propagation_reduction_pct: number | null;
  iterations?: number;
  duration_ms?: number;
}
export interface ConstraintResult {
  rule_id: RuleId;
  scope: Category[];
  state: RuleState;
  reason: string;
}
export interface ConflictDetails {
  code: string;
  message: string;
  rule_id: RuleId | null;
  categories: Category[];
  conflicting_skus: SKU[];
}
export interface PlanNode {
  id: string;
  operator: string;
  preconditions: string[];
  add: string[];
  delete: string[];
  bindings: Record<string, string>;
  status: "UNBOUND" | "BOUND" | "INVALID";
}
export interface PlanEdge {
  id: string;
  source: string;
  target: string;
  kind: "ORDERING" | "CAUSAL";
  predicate: string | null;
}
export interface PlanThreat {
  id: string;
  node_id: string;
  causal_edge_id: string;
  predicate: string;
  status: "OPEN" | "RESOLVED";
  reason: string;
}
export interface PlanRepair {
  threat_id: string;
  action: string;
  reason: string;
}
export interface PlanView {
  status: "UNBOUND" | "VALID" | "INVALID";
  complete: boolean;
  nodes: PlanNode[];
  edges: PlanEdge[];
  open_goals: string[];
  threats: PlanThreat[];
  repairs: PlanRepair[];
}
export interface RunResponse {
  run_id: string;
  revision: number;
  version: string;
  rules_version: string;
  input: RunRequest;
  synthetic: boolean;
  status: RunStatus;
  initial_domains: Domains | null;
  after_binding_domains: Domains | null;
  domains: Domains | null;
  metrics: RunMetrics | null;
  constraints: ConstraintResult[];
  conflict: ConflictDetails | null;
  plan: PlanView | null;
  lower_bound_idr: number | null;
  explicit_subtotal_idr: number | null;
  final_total_idr: number | null;
  remaining_budget_idr: number | null;
  estimated_required_psu_w: number | null;
  events_url: string;
  event_count: number;
}
export type EventType =
  | "INIT" | "POST_CONSTRAINT" | "USER_BINDING" | "SEPARATION"
  | "PASS_END" | "STEP_ADDITION" | "ESTABLISHMENT"
  | "PROMOTION" | "THREAT" | "REPAIR" | "RESULT";
export interface TraceEvent {
  seq: number;
  event_type: EventType;
  pass_no: number | null;
  rule_id: RuleId | null;
  variable: Category | null;
  value_sku: SKU | null;
  before_count: number | null;
  after_count: number | null;
  removed_skus: SKU[];
  snapshot: Domains | null;
  plan_snapshot: PlanView | null;
  reason: string;
}
export interface EventPage {
  run_id: string;
  offset: number;
  limit: number;
  total: number;
  items: TraceEvent[];
}
export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details: { field?: string; message: string }[];
    request_id: string;
  };
}
```

`ERROR` yang dipakai pada RunView frontend adalah state transport/protokol lokal (atau HTTP error); bukan sukses bisnis HTTP 200 dalam proposal ini. Adapter memetakan API snake_case ke RunView tanpa menciptakan data. Field tanpa tanda opsional wajib ada; nilai nullable diisi null jika memang tidak tersedia dan diizinkan. 

### 5.1 Atribut katalog minimum

Nama atribut berikut diusulkan untuk diselaraskan dengan dataset dan database backend. Semua nilai enum teknis harus dinormalisasi saat impor; backend menentukan daftar vocabulary dan alias yang terdokumentasi. Nilai hardware adalah fakta dari sumber/fixture, bukan prediksi AI.

| Category | specs (contoh tipe) |
|---|---|
| CPU | socket:string, power_w:integer, cpu_support_id:string |
| MB | socket:string, supported_cpu_ids:string[], bios_version:string, ram_type:string, ram_slots:integer, max_ram_gb:integer, max_ram_per_module_gb:integer, storage_support:{interface:string,form_factors:string[]}[], form_factor:string, required_connectors:Record<string,integer> |
| RAM | ram_type:string, capacity_gb:integer (total kit), module_count:integer |
| GPU | length_mm:integer, power_w:integer, required_connectors:Record<string,integer> |
| PSU | wattage_w:integer, form_factor:string, connectors:Record<string,integer> |
| STORAGE | interface:string, form_factor:string, capacity_gb:integer |
| CASE | supported_mb_form_factors:string[], supported_psu_form_factors:string[], max_gpu_length_mm:integer, max_cooler_height_mm:integer |
| COOLER | supported_sockets:string[], height_mm:integer, cooling_capacity_w:integer |

Jumlah modul positif; kapasitas, dimensi dan daya menggunakan satuan di nama field. Atribut konektor berisi jumlah konektor fisik per tipe yang disepakati; tipe yang berbeda tidak disamakan otomatis. List CPU support harus sesuai BIOS yang dicatat. Jika data penting C01–C13 hilang, impor normal menolak record atau run melaporkan DATA_INCOMPLETE secara jelas; tidak mengasumsikan PASS. Gambar, brand, dan sumber opsional tidak memengaruhi constraint. Contoh data demo harus diberi synthetic=true.

## 6. GET /catalog/versions

Tanpa parameter. Mengembalikan daftar versi yang dapat dipilih dan versi bawaan (null jika belum ada katalog). Tidak mengubah isi versi lama.

```json
{
  "items": [
    {
      "version": "demo-1",
      "label": "Dataset sintetis demonstrasi",
      "created_at": "2027-01-01T00:00:00Z",
      "synthetic": true,
      "component_count": 13
    }
  ],
  "default_version": "demo-1"
}
```

Frontend menampilkan empty state bila items kosong; tidak membuat run sebelum versi katalog dipilih. Timestamp ilustratif, bukan waktu impor sebenarnya.

## 7. GET /components

Contoh: `GET /api/v1/components?version=demo-1&category=CPU&q=AM5&page=1&limit=20`.

| Query | Wajib | Validasi |
|---|---|---|
| version | Ya | Versi katalog yang ada |
| category | Tidak | Salah satu 8 enum; tanpa category berarti semua |
| q | Tidak | String pencarian SKU/nama/brand/atribut teks yang disepakati; maksimum 200 karakter; kosong berarti tanpa filter |
| page | Tidak | Integer ≥ 1; default 1 |
| limit | Tidak | Integer 1–100; default 20 |

Urutan stabil berdasarkan SKU ascending; total adalah jumlah seluruh record sesuai filter sebelum pagination. Page lewat akhir menghasilkan items kosong. Katalog tidak otomatis disaring berdasarkan CP: frontend menandai kandidat dengan domain run yang aktif, bukan jumlah card yang terlihat.

```json
{
  "version": "demo-1",
  "items": [
    {
      "sku": "DEMO-P2",
      "category": "CPU",
      "name": "Demo CPU AM5",
      "price_idr": 2400000,
      "specs": {
        "socket": "AM5",
        "power_w": 65,
        "cpu_support_id": "DEMO-P2"
      },
      "source_url": null,
      "checked_at": null,
      "image_url": null,
      "synthetic": true
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 1
}
```

404 jika version tidak ada; 422 untuk query salah. Tidak boleh mengambil harga dari versi berbeda untuk menghitung tampilan build.

## 8. POST /cp/runs

Untuk setiap perubahan budget, pilihan, penghapusan pilihan, atau reset, kirim snapshot lengkap input terbaru. Backend memulai dari katalog versi itu, bukan meneruskan domain lama. Pilihan dicatat sebagai binding eksplisit; bila tidak kompatibel, tampilkan konflik, bukan mengganti SKU pengguna.

```json
{
  "version": "demo-1",
  "budget_idr": 10000000,
  "selections": { "CPU": "DEMO-P2" },
  "revision": 1
}
```

| Field | Validasi |
|---|---|
| version | String nonkosong, snapshot tersedia |
| budget_idr | Integer positif, safe integer |
| selections | Object; hanya key kategori legal; value SKU yang ada di kategori dan versi tersebut |
| revision | Integer nonnegatif, safe integer; token korelasi dari frontend, bukan nomor iterasi CP |

SKU yang tidak dikenal/salah kategori → 422. SKU yang valid secara katalog tetapi berkonflik akibat constraint → 200 CONFLICT. Reset: selections = {}. Hapus komponen: hapus key tersebut, bukan kirim null. Server mengembalikan revision yang sama, run ID baru, input asli, dan hasil immutable.

### 8.1 Status bisnis

| Status | Syarat | UI |
|---|---|---|
| PARTIAL | Propagasi selesai/stabil tanpa konflik terdeteksi, tetapi belum seluruh build/plan tervalidasi | Kandidat tersisa & tujuan terbuka; tidak menjamin ada solusi global |
| COMPLETE | 8 domain singleton, semua C01–C13 PASS, plan VALID dan complete | Konfigurasi tervalidasi; tampilkan total final |
| CONFLICT | Constraint menemukan domain kosong atau kontradiksi global | Tampilkan sebab/aturan; pertahankan input |
| PLAN_CONFLICT | Komponen dapat diproses tetapi plan gagal validasi | Tampilkan ancaman/cycle/kontradiksi sesuai laporan backend |
| DATA_INCOMPLETE | Data penting tidak cukup untuk melakukan pemeriksaan yang diminta | Beri pesan data tidak lengkap; jangan tampilkan sebagai valid |

Status PARTIAL dapat mencakup singleton hasil inferensi, tidak sama dengan pilihan eksplisit. COMPLETE tidak mengubah selections pengguna. Domain kosong bukan syarat tunggal CONFLICT: batas bawah global C13 yang melampaui budget dapat membuktikan konflik. Failed service bukan status PARTIAL.

### 8.2 Contoh hasil PARTIAL (HTTP 200)

Contoh berdasarkan perhitungan fixture PRD §6.8, **bukan hasil eksekusi backend nyata**. SKU demo adalah ID ilustratif. Plan hanya UNBOUND, bukan DAG lengkap yang direka.

```json
{
  "run_id": "demo-r1",
  "revision": 1,
  "version": "demo-1",
  "rules_version": "cp-rules-1",
  "input": {
    "version": "demo-1",
    "budget_idr": 10000000,
    "selections": { "CPU": "DEMO-P2" },
    "revision": 1
  },
  "synthetic": true,
  "status": "PARTIAL",
  "initial_domains": {
    "CPU": ["DEMO-P1", "DEMO-P2"],
    "MB": ["DEMO-M1", "DEMO-M2"],
    "RAM": ["DEMO-R1", "DEMO-R2"],
    "GPU": ["DEMO-G1", "DEMO-G2"],
    "PSU": ["DEMO-U1", "DEMO-U2"],
    "STORAGE": ["DEMO-S1"],
    "CASE": ["DEMO-K1"],
    "COOLER": ["DEMO-H1"]
  },
  "after_binding_domains": {
    "CPU": ["DEMO-P2"],
    "MB": ["DEMO-M1", "DEMO-M2"],
    "RAM": ["DEMO-R1", "DEMO-R2"],
    "GPU": ["DEMO-G1", "DEMO-G2"],
    "PSU": ["DEMO-U1", "DEMO-U2"],
    "STORAGE": ["DEMO-S1"],
    "CASE": ["DEMO-K1"],
    "COOLER": ["DEMO-H1"]
  },
  "domains": {
    "CPU": ["DEMO-P2"],
    "MB": ["DEMO-M2"],
    "RAM": ["DEMO-R2"],
    "GPU": ["DEMO-G1"],
    "PSU": ["DEMO-U1", "DEMO-U2"],
    "STORAGE": ["DEMO-S1"],
    "CASE": ["DEMO-K1"],
    "COOLER": ["DEMO-H1"]
  },
  "metrics": {
    "initial": 13,
    "after_binding": 12,
    "remaining": 9,
    "propagation_reduction_pct": 25.0
  },
  "constraints": [
    {"rule_id":"C01","scope":["CPU","MB"],"state":"PASS","reason":"Socket AM5 sesuai"},
    {"rule_id":"C02","scope":["CPU","MB"],"state":"PASS","reason":"Dukungan CPU sesuai pada fixture"},
    {"rule_id":"C03","scope":["MB","RAM"],"state":"PASS","reason":"DDR5 sesuai"},
    {"rule_id":"C04","scope":["MB","RAM"],"state":"PASS","reason":"Kapasitas dan slot sesuai pada fixture"},
    {"rule_id":"C05","scope":["MB","STORAGE"],"state":"PASS","reason":"Storage sesuai pada fixture"},
    {"rule_id":"C06","scope":["MB","CASE"],"state":"PASS","reason":"Form factor sesuai pada fixture"},
    {"rule_id":"C07","scope":["GPU","CASE"],"state":"PASS","reason":"Clearance sesuai pada fixture"},
    {"rule_id":"C08","scope":["CPU","COOLER"],"state":"PASS","reason":"Socket dan kapasitas sesuai pada fixture"},
    {"rule_id":"C09","scope":["COOLER","CASE"],"state":"PASS","reason":"Clearance sesuai pada fixture"},
    {"rule_id":"C10","scope":["PSU","CASE"],"state":"UNKNOWN","reason":"PSU belum tunggal"},
    {"rule_id":"C11","scope":["CPU","GPU","PSU"],"state":"UNKNOWN","reason":"PSU belum tunggal"},
    {"rule_id":"C12","scope":["PSU","GPU","MB"],"state":"UNKNOWN","reason":"PSU belum tunggal"},
    {"rule_id":"C13","scope":["CPU","MB","RAM","GPU","PSU","STORAGE","CASE","COOLER"],"state":"UNKNOWN","reason":"Total final belum terbentuk"}
  ],
  "conflict": null,
  "plan": {
    "status": "UNBOUND",
    "complete": false,
    "nodes": [],
    "edges": [],
    "open_goals": ["VerifiedBuild"],
    "threats": [],
    "repairs": []
  },
  "lower_bound_idr": 9600000,
  "explicit_subtotal_idr": 2400000,
  "final_total_idr": null,
  "remaining_budget_idr": null,
  "estimated_required_psu_w": 294,
  "events_url": "/api/v1/cp/runs/demo-r1/events",
  "event_count": 8
}
```

Catatan: contoh mengasumsikan seluruh aturan nonilustratif pada fixture mempunyai data valid. PASS di sini berarti seluruh variabel pada scope telah singleton dan aturan terverifikasi; jika belum singleton, gunakan UNKNOWN kecuali kontradiksi ditemukan (FAIL). Semua 13 entri muncul satu kali pada hasil CP yang berhasil dievaluasi; DATA_INCOMPLETE boleh memiliki UNKNOWN dengan alasan. Bukan klaim bahwa semua kemungkinan kombinasi sudah diperiksa.

### 8.3 Arti metrik dan angka ringkasan

- initial = jumlah ukuran 8 domain sebelum binding; after_binding = setelah membatasi domain untuk semua pilihan eksplisit; remaining = sesudah propagasi.
- propagation_reduction_pct = 100 × (after_binding − remaining) / after_binding, pembulatan 2 desimal; null jika penyebut nol. Tidak mencampur pengurangan akibat pilihan pengguna dengan pengurangan CP.
- iterations opsional: jumlah pass propagasi selesai; duration_ms opsional: durasi engine di server (bukan delay UI).
- explicit_subtotal_idr = harga pilihan eksplisit; lower_bound_idr = penjumlahan minimum kandidat pada domain nonkosong, null jika tak bisa dihitung. 
- final_total_idr dan remaining_budget_idr hanya numerik jika COMPLETE; remaining = budget − final total. Jangan menampilkan subtotal eksplisit sebagai total akhir.
- estimated_required_psu_w dapat diisi jika CPU dan GPU singleton dan data daya valid; bukan ukuran konsumsi aktual.
- Jika DATA_INCOMPLETE, domain/metrics/plan boleh null dengan alasan conflict.code/data issue; jangan mengisi angka palsu.
- COMPLETE mewajibkan graph dan bukti 13 PASS, 8 domain singleton, plan.complete=true, plan.status=VALID, final total serta budget tersisa. Status ini tidak menjamin keberhasilan perakitan fisik atau kompatibilitas di luar data/rules_version.

### 8.4 Skenario tambahan untuk tes integrasi

| Input demo-1 | Data awal & hasil yang diharapkan |
|---|---|
| 10 juta; CPU=P2 | 13 → 12 → 9; DRR 25%; PARTIAL |
| 10 juta; CPU=P2, PSU=U1 | 13 → 11 → 8; DRR 27.27%; total 9.600.000; sisa 400.000; PSU estimate 294W; COMPLETE hanya bila semua constraint dan plan valid |
| 9 juta; CPU=P2, PSU=U1 | C13 CONFLICT; lower bound 9.600.000 sebelum pemangkasan yang menyebabkan konflik; simpan input eksplisit; angka final null |
| CPU=P2, MB=M1 | C01 CONFLICT; jangan mengganti M1 dengan M2 |
| Hapus CPU dari selections | Hitung ulang domain dari snapshot awal; kandidat lama dapat kembali |

Untuk kasus kedua, hasil lengkap perlu 13 PASS dan graph aktual dari backend. Untuk kasus ketiga, lower_bound_idr pada hasil akhir dapat null bila domain kosong. Fixture tambahan harus direkam dan disetujui, bukan dihasilkan dengan solver palsu di frontend.

## 9. GET /cp/runs/{id}

HTTP 200 mengembalikan RunResponse identik dengan run tersimpan (termasuk input, version, rules_version, event_count). Tidak menjalankan CP ulang atau memakai budget yang sedang diedit di Builder. ID tidak ditemukan → 404. Data runtime immutable selama tersedia; aturan retensi/akses harus disepakati. Frontend harus menganggap run yang tidak lagi ada sebagai tidak dapat dipulihkan.

## 10. GET /cp/runs/{id}/events — CP Visualizer

Query offset default 0 (≥0), limit default 50 (1–200). `total` sama dengan event_count pada hasil run. Event seq mulai 1, monoton, naik satu tanpa gap. Event START/FINISH pada graph adalah operator, bukan enum event terpisah.

| event_type | Makna |
|---|---|
| INIT | Snapshot domain awal lengkap |
| POST_CONSTRAINT | Constraint diposting; rule_id dan alasan |
| USER_BINDING | Pilihan pengguna membatasi domain; delta persis |
| SEPARATION | Nilai kandidat dieliminasi oleh constraint; SKU yang hilang dan alasan |
| PASS_END | Akhir satu pass; pass_no, optional snapshot |
| STEP_ADDITION | Operator plan ditambahkan (plan_snapshot) |
| ESTABLISHMENT | Causal link/precondition ditetapkan (plan_snapshot) |
| PROMOTION | Ordering untuk menangani ancaman (plan_snapshot) |
| THREAT | Ancaman yang terdeteksi (plan_snapshot) |
| REPAIR | Perbaikan sesuai CP yang dilaksanakan backend (plan_snapshot) |
| RESULT | Hasil akhir; snapshot domain dan plan yang tersedia |

Enum di atas mengikuti kegiatan CP pada PRD; emit hanya bila aktivitas benar-benar terjadi. Tahapan dan frekuensi event bukan dipaksakan oleh UI. Untuk pengurangan domain, variable wajib, removed_skus persis, before_count/after_count = ukuran domain kategori tersebut; urutan eliminasi deterministik untuk hasil log yang sama. `value_sku` adalah SKU yang dipilih/dihapus ketika event melibatkan satu SKU; null jika jamak. Snapshot lengkap boleh digunakan selain delta, bukan untuk menyembunyikan perubahan. Plan events menggunakan snapshot plan lengkap sesudah perubahan (proposal sederhana untuk MVP, bisa diganti delta berversi melalui kesepakatan).

### 10.1 Contoh satu halaman log fixture

`GET /api/v1/cp/runs/demo-r1/events?offset=1&limit=2`

```json
{
  "run_id": "demo-r1",
  "offset": 1,
  "limit": 2,
  "total": 8,
  "items": [
    {
      "seq": 2,
      "event_type": "USER_BINDING",
      "pass_no": null,
      "rule_id": null,
      "variable": "CPU",
      "value_sku": "DEMO-P2",
      "before_count": 2,
      "after_count": 1,
      "removed_skus": ["DEMO-P1"],
      "snapshot": null,
      "plan_snapshot": null,
      "reason": "Pengguna memilih CPU DEMO-P2"
    },
    {
      "seq": 3,
      "event_type": "SEPARATION",
      "pass_no": 1,
      "rule_id": "C01",
      "variable": "MB",
      "value_sku": "DEMO-M1",
      "before_count": 2,
      "after_count": 1,
      "removed_skus": ["DEMO-M1"],
      "snapshot": null,
      "plan_snapshot": null,
      "reason": "Socket AM4 tidak cocok dengan CPU AM5"
    }
  ]
}
```

Contoh total 8 adalah log ilustratif ringkas (INIT, USER_BINDING, tiga SEPARATION, dua PASS_END, RESULT), bukan trace aktual atau jumlah iterasi yang diukur. Trace lengkap nyata dapat lebih panjang, termasuk POST_CONSTRAINT dan plan events jika terjadi. Untuk fixture implementasi, rekam semua event dari skenario yang disetujui; selaraskan angka event_count dan total. 

### 10.2 Protokol replay

1. Unduh seluruh halaman untuk runId yang sama; deduplikasi berdasarkan (run_id, seq), urutkan seq, cek total dan gap.
2. INIT memuat snapshot lengkap sesuai initial_domains. Terapkan removed_skus hanya pada kategori yang disebut; verifikasi SKU memang ada dan count benar.
3. Event yang membawa snapshot lengkap harus konsisten dengan delta sebelumnya. Plan_snapshot menggantikan state visual plan, bukan menjalankan operator. 
4. RESULT akhir sesuai domains/plan pada GET run. Cek hasil dan jumlah; bila tidak sesuai, hentikan replay dan tampilkan “Data trace tidak lengkap/tidak konsisten”, tetap tampilkan tabel event yang tersedia.
5. Play/Pause/Next/Previous memindahkan posisi replay; tidak membuat request CP baru atau mengubah build. Domain graph menampilkan scope 13 aturan; plan graph hanya data server.
6. Untuk PARTIAL, graph boleh belum memiliki operator, tampilkan tujuan terbuka. Untuk PLAN_CONFLICT, render ancaman/repair yang benar-benar diberikan. Jangan menciptakan causal link atau ordering.
7. Tidak menghitung ulang eliminasi berdasarkan aturan di frontend. Replay merupakan reproduksi log, bukan solver.

## 11. Kontrak plan graph

Backend mengembalikan PAD: preconditions, add, delete sebagai representasi predicate string yang dapat ditampilkan; frontend tidak mengevaluasi predicate. Node ID unik per run; edge ID unik; source/target mereferensi node yang ada. Edge ORDERING mempunyai predicate=null; CAUSAL membawa predicate yang ditopang. `open_goals` memuat goal yang belum terpenuhi. Threat dan repair mereferensikan ID dalam graph atau riwayat plan yang sama.

Contoh dependensi rencana lengkap sesuai PRD (ilustrasi konseptual, bukan response lengkap):

```mermaid
flowchart LR
    A[START] --> B[8 operator Select independen]
    B --> C[ValidateBuild]
    C --> D[PrepareBoard]
    C --> E[PrepareCase]
    D --> F[Integrate]
    E --> F
    F --> G[VerifyPlan]
    G --> H[FINISH]
```

Pada API, delapan Select adalah node berbeda, bukan satu node agregat. Tidak menambahkan edge antara PrepareBoard dan PrepareCase. Backend memberi ordering dan causal links aktual; goal VerifiedBuild hanya tercapai setelah validasi plan. Tidak perlu membuat “optimal plan” atau menentukan urutan fisik yang tidak dimodelkan. Plan VALID harus tidak mempunyai open goals atau unresolved threats. Visualizer menampilkan dua representasi berbeda: graph CSP (variabel dan constraint) dan graph plan (operator/ordering/causal).

## 12. POST /builds dan GET /builds/{id} (Should)

Simpan referensi run immutable, bukan mengirim ulang total, domain, atau status yang bisa dimanipulasi klien. Bisa menyimpan draft PARTIAL/CONFLICT jika UI menyatakan jelas bukan build tervalidasi. Kebijakan identitas dan akses harus disepakati sebelum publikasi; jangan mengekspos seluruh build orang lain. Jika scope MVP tidak mencakup penyimpanan server, nonaktifkan fitur ini atau beri draft lokal berlabel jelas.

```ts
export interface SaveBuildRequest {
  run_id: string;
  name: string;
}
export interface BuildResponse {
  build_id: string;
  name: string;
  run_id: string;
  version: string;
  status: RunStatus;
  created_at: string;
}
```

POST request:

```json
{ "run_id": "demo-r1", "name": "Rencana PC AM5" }
```

HTTP 201 response (GET build dengan ID yang sama → HTTP 200):

```json
{
  "build_id": "demo-b1",
  "name": "Rencana PC AM5",
  "run_id": "demo-r1",
  "version": "demo-1",
  "status": "PARTIAL",
  "created_at": "2027-01-01T00:00:00Z"
}
```

Nama 1–100 karakter sesudah trim; run harus ada dan dapat diakses oleh pemilik request. Restore membaca GET run_id; revalidasi memerlukan POST run baru dengan input/versi yang ditentukan pengguna. Jangan menimpa hasil historis. Retensi run yang direferensikan build harus konsisten. Saat migrasi katalog, pengguna memilih versi baru secara eksplisit, tidak mengganti otomatis.

## 13. POST /admin/catalog/import (Should)

Admin-protected, bukan fitur pengguna umum. JSON snapshot utuh; bukan file upload multipart dalam proposal ini. Backend memvalidasi sebelum commit atomik; versi existing tidak dapat ditimpa. Metode autentikasi admin belum diputuskan; token jika dipilih tidak boleh ada di kode atau VITE_*.

```ts
export interface ImportCatalogRequest {
  version: string;
  label: string;
  synthetic: boolean;
  components: ComponentRecord[];
}
export interface ImportCatalogResponse {
  version: string;
  component_count: number;
  created_at: string;
  synthetic: boolean;
}
```

Request memuat seluruh record katalog sesuai §5.1. Validasi: version unik, SKU unik per snapshot, kategori sah, cakupan 8 kategori untuk versi yang digunakan builder, atribut wajib, angka/satuan valid, referensi dukungan CPU konsisten, flag synthetic konsisten. Batas payload/ukuran dataset disepakati tim. Semua gagal → tidak ada perubahan parsial. Publikasikan versi baru hanya setelah validasi; default_version mengikuti kebijakan backend yang disetujui.

- 201: versi baru berhasil disimpan.
- 409: version sudah ada.
- 422: schema/record tidak valid.
- 401/403: belum autentikasi/tidak berhak.
- 413: payload terlalu besar apabila limit telah diterapkan.

Invalidate cache daftar versi sesudah impor sukses; cache katalog lama tetap valid.

## 14. HTTP error contract

| HTTP | Code contoh | Kondisi |
|---|---|---|
| 400 | INVALID_JSON | JSON tidak dapat diparse |
| 401 | UNAUTHENTICATED | Endpoint terlindungi tanpa autentikasi |
| 403 | FORBIDDEN | Tidak berhak |
| 404 | VERSION_NOT_FOUND / RUN_NOT_FOUND / BUILD_NOT_FOUND | Resource tidak tersedia |
| 409 | VERSION_EXISTS | Bentrok versi katalog |
| 413 | PAYLOAD_TOO_LARGE | Batas body terlampaui |
| 422 | VALIDATION_ERROR | Tipe, nilai, SKU/kategori, query atau field salah |
| 429 | RATE_LIMITED | Rate limit bila diaktifkan |
| 500 | INTERNAL_ERROR | Kesalahan server yang tidak terduga |
| 503 | SERVICE_UNAVAILABLE | Service tidak siap/temporarily unavailable |

Contoh 422:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input tidak valid.",
    "details": [
      {"field":"budget_idr","message":"Anggaran harus berupa integer positif."}
    ],
    "request_id": "req-demo-1"
  }
}
```

Konflik constraint **bukan 409**. POST valid yang berhasil menemukan konflik mengembalikan RunResponse 200, status CONFLICT/PLAN_CONFLICT dengan conflict nonnull (code, message, rule_id jika terkait, categories, conflicting_skus); tidak mengembalikan ErrorResponse. DATA_INCOMPLETE memakai kode penyebab pada conflict. Jangan bocorkan stacktrace, SQL, secret atau isi konfigurasi. Pesan field dapat dipetakan ke React Hook Form. Request_id untuk diagnosis; error jaringan/non-JSON ditangani sebagai error transport, bukan direka menjadi hasil CP.

## 15. Integrasi React.js + TypeScript + Vite

### 15.1 Env dan deployment

```dotenv
# .env.example (bukan secret)
VITE_API_MODE=http
VITE_API_BASE_URL=/api/v1
VITE_API_TIMEOUT_MS=10000
```

- Saat backend belum tersedia: VITE_API_MODE=fixture, tampilkan label MODE DEMO / DATA SINTETIS. Fixture hanya mendukung input yang tercatat, input lain menampilkan skenario belum tersedia.
- Dev: Vite proxy /api/v1 ke origin backend yang disepakati, tanpa asumsi FastAPI/Express/Laravel.
- Deploy frontend terpisah: VITE_API_BASE_URL dapat berupa URL absolut HTTPS berakhiran /api/v1; backend mengizinkan origin frontend lewat CORS. Base dapat relatif bila reverse proxy same-origin tersedia.
- Repository GitHub menyimpan kode, dokumentasi dan .env.example; GitHub repository bukan server backend. Jika memakai GitHub Pages (opsional), host API di tempat lain, atur base Vite dan strategi routing SPA, CORS origin yang tepat. Backend tidak dapat dijalankan oleh hosting statis.
- Variabel VITE_* dapat dibaca publik; jangan menyimpan credential. Setup autentikasi, deployment, dan URL production ditetapkan bersama backend.

### 15.2 Service interface

```ts
export interface ApiPort {
  listVersions(signal?: AbortSignal): Promise<CatalogVersionsResponse>;
  listComponents(params: {
    version: string; category?: Category; q?: string;
    page?: number; limit?: number;
  }, signal?: AbortSignal): Promise<ComponentPage>;
  runCp(input: RunRequest, signal?: AbortSignal): Promise<RunResponse>;
  getRun(id: string, signal?: AbortSignal): Promise<RunResponse>;
  getEvents(id: string, offset: number, limit: number,
    signal?: AbortSignal): Promise<EventPage>;
}
```

ApiPort memiliki implementasi HTTP dan fixture yang sama secara tipe. GET dan POST menggunakan fetch/adapter tunggal; parse body dan schema runtime, cek HTTP status, lalu mapping DTO. URL encode id dan query, gunakan AbortSignal dan timeout. Rute event diambil melalui port berdasarkan run ID; jika events_url disediakan, validasi path sesuai API sendiri, jangan fetch origin asing sembarang. Optional build/admin port dipisahkan.

Struktur yang disarankan (nama file bisa mengikuti frontend-spec.md):

```text
src/
  types/api.ts
  schemas/api.schema.ts
  services/api/
    port.ts
    http.ts
    fixture.ts
    errors.ts
  features/
    catalog/
    builder/
    visualizer/
  stores/buildStore.ts
  mocks/
    mock-data.json          # deliverable terpisah, belum dibuat
.env.example
docs/api-contract.md
```

### 15.3 Race condition dan ownership

1. Input browser berupa budget dan selections eksplisit. Naikkan revision pada setiap perubahan input; version change/reset juga membatalkan sesi aktif.
2. Kirim POST snapshot immutable. Abaikan respons bila revision atau session token lokal berbeda dari request terbaru atau input/version tidak cocok. Abort request lama bila memungkinkan; server mungkin sudah selesai, jadi abort saja tidak cukup.
3. Saat request berlangsung, pertahankan input, beri loading, tandai run lama stale dan jangan menyatakan build terbaru kompatibel.
4. Simpan run sukses aktif berdasarkan run_id. Trace selalu dari run tersebut; run historis dibuka sebagai snapshot tersendiri.
5. Gunakan TanStack Query untuk GET (key mencakup mode/version/runId/filter/pagination sesuai frontend-spec), Zustand untuk draft & revision, RHF untuk form. POST mutasi bukan GET cache.
6. POST retry otomatis dinonaktifkan; kegagalan jaringan dapat terjadi setelah server membuat run. Retry eksplisit mungkin menghasilkan run baru. GET retry terbatas pada error temporer.
7. Frontend tidak menganggap kartu yang belum termuat sebagai kandidat tereliminasi. Domain IDs dan metrics berasal dari server; harga tampilan berasal dari versi yang sama.
8. Pada contoh fixture, echo revision request tanpa mengubah hasil log substantif. Jangan gabungkan cache fixture dengan HTTP.

## 16. Keamanan, kinerja, konsistensi

- Server validasi schema dan referensi seluruh input; gunakan query database aman/parameterized sesuai stack nantinya.
- HTTPS saat publikasi; CORS hanya origin yang dibutuhkan. CORS bukan autentikasi atau otorisasi; untuk cookie lintas origin tetapkan credential, CSRF, dan pengaturan cookie sesuai metode yang dipilih.
- Endpoint admin wajib otorisasi server. Endpoint build/run/events perlu kebijakan akses konsisten (mis. sesi/pemilik/akses demo), terutama jika public. ID opaque tidak merupakan kontrol akses.
- Render pesan dan predicate sebagai teks, hindari dangerouslySetInnerHTML. Jangan memuat gambar/sumber URL dengan skema berbahaya.
- Batasi page/limit dan payload; rate limit/timeout server sesuai kebutuhan. Log hanya informasi yang diperlukan.
- Target PRD p95 engine ≤ 1 detik pada ukuran dataset uji yang disepakati; ukur sungguhan, bukan asumsi. Timeout UI usulan 10 detik, bukan SLA dan bukan angka benchmark.
- Run dan event atomik secara logis: API tidak mengembalikan run sukses dengan trace setengah tersimpan. Penyimpanan fisik/retensi TBD.
- Validasi intersection domain dan extensional data terjadi di engine; adapter hanya memeriksa kontrak, bukan menyelesaikan CSP.

## 17. Matriks pengujian kontrak dan acceptance

| ID | Skenario | Ekspektasi |
|---|---|---|
| API-01 | Katalog versi demo-1 | HTTP 200, 13 record snapshot (total pagination benar) |
| API-02 | Versi tidak ada | HTTP 404 ErrorResponse |
| API-03 | Kategori/query/page invalid | HTTP 422; UI pesan jelas |
| API-04 | POST CPU=P2 budget 10 juta | 200 PARTIAL; 13/12/9, 25%; M1/R1/G2 hilang |
| API-05 | CPU=P2 dan PSU=U1 | COMPLETE hanya bila 8 singleton, 13 PASS, plan valid; 9.6 juta; 294W |
| API-06 | Budget 9 juta dengan pilihan tetap | 200 CONFLICT C13, input dipertahankan |
| API-07 | CPU=P2 dan MB=M1 | 200 CONFLICT C01, tidak override SKU |
| API-08 | Pilihan salah kategori/SKU | 422; bukan konflik CP |
| API-09 | Hapus/reset pilihan | Domain dievaluasi dari initial snapshot |
| API-10 | Payload COMPLETE tanpa 13 PASS/plan | Schema/consistency defect, UI tidak menampilkan tervalidasi |
| API-11 | Missing atribut penting | DATA_INCOMPLETE atau impor 422; tidak dianggap PASS |
| API-12 | GET run lama setelah perubahan budget | Input, hasil, versi, revision lama tetap konsisten |
| API-13 | Trace multi-page | seq utuh, replay tepat, hasil terakhir cocok dengan run |
| API-14 | Trace gap/count mismatch | Replay dihentikan; pesan data tidak konsisten |
| API-15 | Response revision lama tiba terakhir | UI tidak menimpa run terbaru |
| API-16 | Error 500/503/network/timeout | Preserve draft; error & retry; bukan PARTIAL |
| API-17 | PLAN_CONFLICT | Operator/ancaman aktual ditampilkan; tidak memperbaiki di frontend |
| API-18 | Fixture skenario tidak dikenal | Pesan tidak tersedia; tidak menjalankan solver |
| API-19 | Save dan restore (Should) | 201/200, referensi ke snapshot immutable |
| API-20 | Admin tanpa izin/versi duplikat (Should) | 401/403 atau 409; katalog lama tidak berubah |

Unit test schema dan adapter; integration test HTTP terhadap backend aktual; component test status UI; E2E skenario demo dan live terpisah. Fixture adalah data uji sintetis, bukan hasil pengujian yang telah dijalankan. Tes performa dan penilaian akurasi CP dilaksanakan setelah engine tersedia.

## 18. Kesepakatan sebelum implementasi

| Item | Status / keputusan |
|---|---|
| React.js + TypeScript + Vite | Dipilih untuk frontend dan cocok dengan SPA |
| Algoritma AI | CP saja, sesuai PRD/materi IFB305 |
| Rute dan kategori | Mengikuti PRD |
| Bahasa/framework/database backend | TBD — keputusan tim backend |
| Schema atribut teknis, rule state, status DATA_INCOMPLETE, plan/trace | Proposal; perlu review backend |
| Waktu dan penyimpanan run, autentikasi/akses admin, origin, port | TBD bersama tim |
| Fixture/mock-data.json | Deliverable terpisah; belum dibuat |
| Hosting | GitHub untuk repository; layanan deployment belum ditetapkan |
| OpenAPI | Setelah schema disepakati, buat openapi.yaml dan gunakan sebagai rujukan mesin bila diperlukan |

Urutan kerja:
1. Bagikan dokumen ini ke tim backend, sepakati tipe, constraint registry, error, dan trace sebelum coding.
2. Buat fixture dan Zod schema, bangun halaman React dengan ApiPort.
3. Backend implementasikan 5 rute Must dan tes fixture dengan engine CP.
4. Sambungkan HTTP adapter, uji kontrak dan visualizer, cocokkan hasil CP dengan contoh PRD.
5. Implementasikan rute Should bila waktu cukup; dokumentasikan konfigurasi deployment dan jalankan acceptance test.

Perubahan kontrak harus dicatat pada pull request dan diperiksa kedua tim; jangan diam-diam mengubah field wire atau menyamakan framework frontend dengan backend.

**Riwayat:** v0.1.0 — draft awal, React.js SPA, backend-agnostic; belum disahkan atau diuji terhadap server.
