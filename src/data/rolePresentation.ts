import type { UserRole } from '../types/auth';

export const ROLE_PRESENTATION: Record<
  UserRole,
  { label: string; summary: string; access: string[] }
> = {
  EMPLOYEE: {
    label: 'Karyawan',
    summary: 'Ajukan tiket dan pantau tindak lanjut permintaan Anda.',
    access: ['Membuat tiket', 'Melihat tiket dan riwayat milik sendiri', 'Memberi informasi tambahan'],
  },
  ADMIN: {
    label: 'Admin',
    summary: 'Meninjau tiket masuk dan meneruskan tiket yang disetujui ke IT/GA.',
    access: ['Melihat semua tiket', 'Meninjau, menyetujui, atau menolak tiket', 'Menugaskan tiket ke petugas atau tim IT/GA'],
  },
  IT_GA: {
    label: 'IT/GA',
    summary: 'Menangani tiket yang ditugaskan kepada Anda atau tim Anda.',
    access: ['Melihat tiket yang ditugaskan kepada Anda atau tim', 'Menerima dan mengerjakan tiket', 'Meminta informasi atau menandai pekerjaan selesai'],
  },
  SUPER_ADMIN: {
    label: 'Super Admin',
    summary: 'Memiliki gabungan akses Admin dan IT/GA.',
    access: ['Melihat dan mengelola semua tiket', 'Meninjau dan menugaskan tiket', 'Mengerjakan tiket serta menutup tiket yang selesai'],
  },
};
