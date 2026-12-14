# Product Requirements Document (PRD)
# Fixora — Internal Helpdesk Application

**Document Version:** 1.0  
**Product Name:** Fixora  
**Product Type:** Internal Web-Based Helpdesk Application  
**Current Development Stage:** Cloudflare Workers and D1 integration
**Primary Language:** Indonesian  
**Status:** Draft — database integration in progress

---

## 1. Product Overview

### 1.1 Background

Fixora merupakan aplikasi internal perusahaan yang digunakan oleh karyawan untuk mengajukan permintaan bantuan, melaporkan permasalahan, dan memantau proses penyelesaian tiket melalui satu platform terpusat.

Aplikasi ini bertujuan menggantikan proses pelaporan manual melalui chat atau komunikasi informal dengan sistem ticketing yang lebih terstruktur dan transparan.

### 1.2 Product Goals

1. Mempermudah karyawan dalam membuat tiket bantuan.
2. Memudahkan karyawan memantau status permintaan.
3. Menyediakan riwayat seluruh tiket yang pernah diajukan.
4. Menyediakan informasi perkembangan penanganan tiket.
5. Memberikan pengalaman penggunaan yang sederhana, konsisten, dan responsif.

### 1.3 Target Users

**Employee**

Karyawan perusahaan yang menggunakan Fixora untuk:
- Mengajukan permintaan bantuan IT.
- Melaporkan masalah perangkat atau aplikasi.
- Mengajukan permintaan fasilitas atau barang.
- Memantau status tiket.
- Melihat riwayat pengajuan.

**Admin / Support (Future Scope)**

Tim IT dan General Affairs yang nantinya akan menggunakan Fixora untuk:
- Mengelola tiket masuk.
- Melakukan assignment tiket.
- Mengubah status dan prioritas.
- Memberikan tanggapan.
- Mengelola kategori dan laporan.

Admin / Support belum termasuk dalam implementasi fase Employee Portal saat ini.

---

## 2. Product Scope

### 2.1 Current Scope

Implementasi Employee Portal dengan fitur:

1. Dashboard
2. Request Ticket
3. Status Ticket
4. Ticket Detail
5. History Ticket
6. Registrasi dan login email/kata sandi
7. Penyimpanan akun dan tiket melalui Cloudflare Workers dan D1

### 2.2 Out of Scope

Fitur berikut belum termasuk dalam implementasi saat ini:

- Email atau push notification.
- Admin / Support dashboard.
- Real-time chat.
- SLA automation.
- Penyimpanan berkas lampiran (metadata tersimpan, file binary belum tersimpan).
- Verifikasi email dan pemulihan kata sandi.

---

## 3. General UI/UX Requirements

### 3.1 Design Reference

Figma merupakan sumber utama untuk seluruh keputusan visual.

AI developer wajib:

1. Membaca dan memahami desain Figma sebelum implementasi.
2. Menggunakan frame dan komponen Figma sebagai acuan.
3. Mempertahankan warna, typography, spacing, layout, icon, border radius, dan komposisi visual.
4. Menggunakan kembali komponen yang sudah tersedia.
5. Tidak membuat desain alternatif jika desain sudah tersedia di Figma.
6. Tidak mengubah desain Dashboard yang sudah selesai kecuali memang diperlukan untuk integrasi navigasi.

Jika terdapat elemen yang belum dijelaskan di PRD, prioritaskan desain Figma. Jika elemen juga tidak tersedia di Figma, gunakan pola desain yang sudah ada pada aplikasi.

### 3.2 Design Consistency

Seluruh halaman harus memiliki konsistensi pada:

- Sidebar navigation.
- Header / topbar.
- Breadcrumb jika tersedia pada desain.
- Typography.
- Color palette.
- Button style.
- Form input.
- Table.
- Status badge.
- Card.
- Modal / dialog.
- Loading, empty, dan error states.

### 3.3 Responsive Design

Aplikasi harus mendukung:
- Desktop.
- Tablet.
- Mobile.

Pertahankan layout Figma pada resolusi desktop, lalu adaptasikan layout untuk layar lebih kecil tanpa menghilangkan fungsi utama.

---

## 4. Functional Requirements

## 4.1 Dashboard (Existing)

Dashboard sudah tersedia dan menjadi bagian dari baseline aplikasi.

Ketentuan:
- Jangan melakukan redesign.
- Pertahankan struktur dan komponen yang sudah ada.
- Pastikan navigasi ke halaman lain dapat digunakan.
- Jika terdapat statistik tiket, gunakan data tiket dari D1.

## 4.2 Request Ticket

### Description

Halaman untuk membuat tiket baru.

### Functional Requirements

Pengguna dapat:
1. Membuka halaman Request Ticket dari sidebar atau quick action.
2. Memilih jenis permintaan.
3. Memilih kategori atau subkategori jika tersedia pada desain.
4. Mengisi judul atau ringkasan permasalahan.
5. Mengisi deskripsi detail.
6. Menentukan informasi tambahan yang dibutuhkan sesuai form Figma.
7. Melampirkan file jika tersedia pada desain.
8. Mengirim tiket.
9. Mendapatkan feedback ketika tiket berhasil dibuat.

### Request Types

Contoh jenis permintaan:

**IT Support**
- Hardware.
- Software.
- Network / Internet.
- Account / Access.
- Application Issue.
- Other IT Issues.

**General Affairs**
- Office Equipment.
- Facility.
- Stationery.
- Other Requests.

Daftar kategori final harus mengikuti pilihan yang tersedia pada desain Figma atau konfigurasi produk.

### Validation

- Field wajib tidak boleh kosong.
- Tampilkan pesan validasi yang jelas.
- Validasi format file dan ukuran jika upload tersedia.
- Cegah submit ketika input tidak valid.
- Tampilkan feedback ketika tiket berhasil dibuat.

### After Submission

Ketika tiket berhasil dibuat:
- Buat ticket ID melalui backend.
- Set status awal menjadi `Submitted`.
- Simpan tiket pada D1.
- Tampilkan konfirmasi keberhasilan.
- Sediakan navigasi menuju halaman detail atau Status Ticket.

---

## 4.3 Status Ticket

### Description

Halaman untuk melihat seluruh tiket yang masih membutuhkan penanganan atau sedang diproses.

### Functional Requirements

Pengguna dapat:
1. Melihat daftar tiket.
2. Melihat Ticket ID.
3. Melihat subject atau judul tiket.
4. Melihat kategori.
5. Melihat tanggal pengajuan.
6. Melihat status terkini.
7. Melihat prioritas jika tersedia.
8. Melakukan pencarian tiket.
9. Melakukan filter berdasarkan status.
10. Membuka detail tiket.

### Ticket Status

Gunakan status berikut sebagai standar awal:

| Status | Description |
|---|---|
| Submitted | Tiket berhasil diajukan |
| Open | Tiket telah diterima untuk diproses |
| In Progress | Tiket sedang dikerjakan |
| Waiting for User | Menunggu informasi dari karyawan |
| Resolved | Permasalahan telah diselesaikan |
| Closed | Tiket telah ditutup |
| Rejected | Tiket tidak dapat diproses |

Status badge harus memiliki visual yang konsisten dan mudah dibedakan.

---

## 4.4 Ticket Detail

### Description

Halaman untuk melihat detail satu tiket.

Halaman ini dapat diakses melalui Status Ticket maupun History Ticket.

### Functional Requirements

Tampilkan informasi:
- Ticket ID.
- Subject.
- Category.
- Description.
- Submitted date.
- Current status.
- Priority jika tersedia.
- Attachment jika tersedia.
- Assigned support jika tersedia.
- Timeline aktivitas tiket.
- Komentar atau tanggapan dari support jika tersedia.

### Ticket Timeline

Contoh alur:

1. Ticket Submitted.
2. Ticket Received.
3. Ticket In Progress.
4. Ticket Resolved.
5. Ticket Closed.

Timeline disimpan bersama tiket dan mengikuti status aktual tiket.

### Comments

Jika desain Figma menyediakan fitur komentar:
- Tampilkan percakapan antara karyawan dan support.
- Bedakan pesan berdasarkan pengirim.
- Tampilkan nama dan waktu pesan.
- Sediakan input pesan jika fitur tersebut tersedia dalam desain.

Jangan mengimplementasikan fitur yang tidak terdapat dalam desain tanpa alasan yang jelas.

---

## 4.5 History Ticket

### Description

Halaman untuk melihat seluruh tiket yang pernah diajukan oleh pengguna, termasuk tiket yang sudah selesai maupun belum selesai.

### Functional Requirements

Pengguna dapat:
1. Melihat daftar seluruh tiket.
2. Melihat Ticket ID.
3. Melihat subject.
4. Melihat kategori.
5. Melihat tanggal pengajuan.
6. Melihat status terakhir.
7. Melakukan pencarian.
8. Melakukan filter berdasarkan status.
9. Melakukan filter berdasarkan periode tanggal jika tersedia pada desain.
10. Membuka detail tiket.
11. Menggunakan pagination jika diperlukan.

History Ticket harus menggunakan data yang sama dengan Request Ticket dan Status Ticket.

---

## 5. Data Model

Gunakan struktur data yang konsisten antara frontend dan backend.

### Ticket

```typescript
type TicketStatus =
  | "SUBMITTED"
  | "OPEN"
  | "IN_PROGRESS"
  | "WAITING_FOR_USER"
  | "RESOLVED"
  | "CLOSED"
  | "REJECTED";

type TicketPriority =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "URGENT";

type TicketType = "IT_SUPPORT" | "GENERAL_AFFAIRS";

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  type: TicketType;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  submittedAt: string;
  updatedAt: string;
  requester: {
    id: string;
    name: string;
    email: string;
  };
  attachments: Attachment[];
  timeline: TicketTimeline[];
  comments: TicketComment[];
}

interface Attachment {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  url?: string;
}

interface TicketTimeline {
  id: string;
  status: TicketStatus;
  description: string;
  createdAt: string;
  createdBy: string;
}

interface TicketComment {
  id: string;
  message: string;
  sender: string;
  senderRole: "EMPLOYEE" | "SUPPORT";
  createdAt: string;
}
```

Catatan:
- Data model ini merupakan acuan awal frontend.
- Sesuaikan jika struktur project sudah memiliki model serupa.
- Jangan membuat duplikasi tipe data.
- Gunakan satu sumber data tiket untuk semua halaman.

---

## 6. Application Navigation

Navigasi utama Employee Portal:

| Menu | Route Suggestion | Description |
|---|---|---|
| Dashboard | `/dashboard` | Ringkasan tiket |
| Request Ticket | `/tickets/create` | Membuat tiket baru |
| Status Ticket | `/tickets/status` | Melihat tiket aktif |
| History Ticket | `/tickets/history` | Melihat seluruh riwayat |

Detail tiket:

`/tickets/:ticketId`

Route di atas merupakan rekomendasi. Jika project sudah memiliki konvensi routing, ikuti konvensi yang ada.

---

## 7. State Management

1. D1 menjadi sumber data untuk akun dan tiket.
2. Gunakan state management yang sudah tersedia pada project.
3. Pastikan data tiket konsisten ant halaman.
4. Tiket yang dibuat pada Request Ticket harus muncul pada Status Ticket dan History Ticket.
5. Session menggunakan cookie HttpOnly; jangan menyimpan token autentikasi di localStorage.

---

## 8. Technical Requirements

### Frontend Stack

Ikuti teknologi yang sudah digunakan project. Rekomendasi stack:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- shadcn/ui.
- Lucide React.
- React Router.
- Zustand (jika diperlukan).

### Cloudflare Integration

- Deploy frontend dan API melalui Cloudflare Workers Static Assets.
- Worker API hanya mengakses database lewat binding D1 bernama `DB`.
- Gunakan `npm run build` sebagai build command dan `npx wrangler deploy` sebagai deploy command.
- Jalankan migration dari direktori `migrations/` pada database D1 sebelum deploy.
- Pendaftaran ditolak sampai domain perusahaan dikonfigurasi pada `FIXORA_ALLOWED_EMAIL_DOMAINS`.
- File lampiran saat ini hanya menyimpan metadata di D1. Gunakan Cloudflare R2 jika file binary perlu disimpan.

### Code Quality

- Gunakan TypeScript dengan type yang jelas.
- Gunakan reusable components.
- Pisahkan page, component, hook, service, store, dan types secara terstruktur.
- Hindari duplikasi kode.
- Hindari penggunaan `any` jika tidak diperlukan.
- Gunakan semantic HTML.
- Pastikan tidak ada error TypeScript.
- Pastikan aplikasi dapat dijalankan dan di-build.

### Architecture

Contoh struktur:

```text
src/
├── components/
│   ├── ui/
│   ├── layout/
│   ├── tickets/
│   └── shared/
├── layouts/
├── pages/
│   ├── dashboard/
│   ├── tickets/
│   │   ├── request/
│   │   ├── status/
│   │   ├── history/
│   │   └── detail/
├── hooks/
├── services/
├── stores/
├── types/
├── utils/
└── routes/
```

Struktur ini merupakan rekomendasi, bukan kewajiban untuk merombak project yang sudah ada.

---

## 9. Acceptance Criteria

### Request Ticket
- Form sesuai desain Figma.
- Pengguna dapat mengisi dan mengirim tiket.
- Validasi form berjalan.
- Tiket baru mendapatkan ID.
- Tiket tersimpan dalam D1.
- Tiket muncul pada halaman terkait.

### Status Ticket
- Daftar tiket aktif dapat ditampilkan.
- Search dan filter berfungsi.
- Status ditampilkan dengan badge.
- Detail tiket dapat dibuka.

### Ticket Detail
- Informasi tiket ditampilkan dengan benar.
- Timeline sesuai riwayat tiket.
- Komentar ditampilkan jika tersedia pada desain.
- Navigasi kembali berfungsi.

### History Ticket
- Seluruh tiket pengguna dapat ditampilkan.
- Search dan filter berfungsi.
- Pagination berfungsi jika tersedia.
- Detail tiket dapat dibuka.

### General
- Desain konsisten dengan Figma.
- Navigasi antarhalaman berjalan.
- Tidak merusak Dashboard existing.
- Tidak ada error TypeScript.
- Build berhasil.
- Layout responsif.

---

## 10. Development Roadmap

| Phase | Feature | Priority |
|---|---|---|
| 1 | Request Ticket | High |
| 2 | Status Ticket | High |
| 3 | Ticket Detail | High |
| 4 | History Ticket | High |
| 5 | Integrasi dan konsistensi data | High |
| 6 | Backend API dan database D1 | In progress |
| 7 | Authentication dan authorization email/kata sandi | In progress |
| 8 | Admin / Support Portal | Future |
| 9 | Notification dan reporting | Future |

---

## 11. AI Development Guidelines

Dokumen ini menjadi acuan utama AI ketika mengembangkan Fixora.

Sebelum melakukan perubahan kode, AI wajib:

1. Membaca PRD ini secara menyeluruh.
2. Memeriksa struktur project dan implementasi yang sudah ada.
3. Memeriksa teknologi dan library yang sudah digunakan.
4. Membaca desain Figma untuk halaman yang sedang dikerjakan.
5. Mengidentifikasi komponen yang bisa digunakan kembali.
6. Memastikan implementasi tidak merusak fitur existing.

### Implementation Rules

- Implementasikan satu fitur dalam satu tahap.
- Jangan mengubah seluruh struktur project tanpa kebutuhan.
- Jangan melakukan redesign terhadap halaman yang sudah selesai.
- Jangan menambahkan fitur yang tidak diminta.
- Jangan mengganti library yang sudah digunakan tanpa alasan.
- Jangan menghapus komponen existing yang masih digunakan.
- Gunakan D1 sebagai sumber data akun dan tiket.
- Pastikan seluruh interaksi UI benar-benar berfungsi.
- Jangan membuat tombol atau menu yang hanya bersifat dekoratif.
- Jika ada ketidaksesuaian antara PRD dan Figma, prioritaskan Figma untuk keputusan visual dan PRD untuk kebutuhan fungsional.
- Jika terdapat requirement yang ambigu dan tidak bisa disimpulkan dari keduanya, tanyakan sebelum mengambil keputusan besar.

### Definition of Done

Sebuah fitur dinyatakan selesai jika:
- Implementasi sesuai Figma.
- Acceptance criteria terpenuhi.
- Navigasi berjalan.
- Interaksi berfungsi.
- Tidak merusak fitur existing.
- Tidak terdapat error TypeScript.
- Build berhasil.