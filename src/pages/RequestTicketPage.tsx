import {
  AlertCircle,
  AlertTriangle,
  Barcode,
  Bold,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Code2,
  FileText,
  Italic,
  Link2,
  List,
  MapPin,
  Package,
  Paperclip,
  Phone,
  Save,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FormField } from '../components/forms/FormField';
import { TextInput } from '../components/forms/TextInput';
import { AppShell } from '../layouts/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { useTickets } from '../contexts/TicketContext';
import { isTicketPriority, isTicketType } from '../types/tickets';
import type {
  Attachment,
  CreateTicketInput,
  TicketPriority,
  TicketType,
} from '../types/tickets';

const DRAFT_STORAGE_KEY = 'fixora:request-ticket-draft:v1';
const MAX_SUBJECT_LENGTH = 80;
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const MAX_ATTACHMENT_COUNT = 10;
const MAX_TOTAL_ATTACHMENT_SIZE = 30 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(['image/png', 'image/jpeg', 'application/pdf']);
const ALLOWED_FILE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'pdf']);

const CATEGORIES: Record<TicketType, string[]> = {
  IT_SUPPORT: [
    'Hardware',
    'Software',
    'Network / Internet',
    'Account / Access',
    'Application Issue',
    'Other IT Issues',
  ],
  GENERAL_AFFAIRS: ['Office Equipment', 'Facility', 'Stationery', 'Other Requests'],
};

const REQUEST_TYPES: {
  value: TicketType;
  title: string;
  description: string;
  Icon: typeof AlertTriangle;
}[] = [
  {
    value: 'IT_SUPPORT',
    title: 'Laporan Masalah (Incident Report)',
    description: 'Kerusakan fasilitas, jaringan kantor, perangkat/PC, printer, AC, furnitur, dll.',
    Icon: AlertTriangle,
  },
  {
    value: 'GENERAL_AFFAIRS',
    title: 'Ajukan Kebutuhan Barang (Asset Request)',
    description: 'Pengadaan perangkat kerja, perlengkapan baru, replacement barang, atau kebutuhan aset tertentu.',
    Icon: Package,
  },
];

const PRIORITIES: {
  value: TicketPriority;
  label: string;
  shortLabel: string;
  className: string;
}[] = [
  { value: 'LOW', label: 'Rendah', shortLabel: 'Low', className: 'text-slate-500' },
  { value: 'MEDIUM', label: 'Sedang', shortLabel: 'Medium', className: 'text-amber-600' },
  { value: 'HIGH', label: 'Tinggi', shortLabel: 'High', className: 'text-[#0b69d1]' },
  { value: 'URGENT', label: 'Darurat', shortLabel: 'Urgent', className: 'text-red-600' },
];

interface RequestFormValues {
  type: TicketType;
  category: string;
  assetId: string;
  subject: string;
  description: string;
  location: string;
  contactPhone: string;
  priority: TicketPriority | '';
  procurementEnabled: boolean;
  itemName: string;
  quantity: string;
  reason: string;
  estimatedNeededAt: string;
}

type RequestFormErrors = Partial<
  Record<
    'category' | 'subject' | 'description' | 'location' | 'contactPhone' | 'priority' | 'quantity',
    string
  >
>;

type Feedback = {
  type: 'success' | 'error' | 'info';
  message: string;
  ticketNumber?: string;
};

const EMPTY_FORM: RequestFormValues = {
  type: 'IT_SUPPORT',
  category: '',
  assetId: '',
  subject: '',
  description: '',
  location: '',
  contactPhone: '',
  priority: 'HIGH',
  procurementEnabled: true,
  itemName: '',
  quantity: '',
  reason: '',
  estimatedNeededAt: '',
};

function isRequestFormValues(value: unknown): value is RequestFormValues {
  if (typeof value !== 'object' || value === null) return false;
  const form = value as Record<string, unknown>;

  return (
    isTicketType(form.type) &&
    typeof form.category === 'string' &&
    typeof form.assetId === 'string' &&
    typeof form.subject === 'string' &&
    typeof form.description === 'string' &&
    typeof form.location === 'string' &&
    typeof form.contactPhone === 'string' &&
    (form.priority === '' || isTicketPriority(form.priority)) &&
    typeof form.procurementEnabled === 'boolean' &&
    typeof form.itemName === 'string' &&
    typeof form.quantity === 'string' &&
    typeof form.reason === 'string' &&
    typeof form.estimatedNeededAt === 'string'
  );
}

function initializeForm(): { values: RequestFormValues; feedback: Feedback | null } {
  try {
    const storedDraft = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (storedDraft === null) return { values: EMPTY_FORM, feedback: null };

    const parsed: unknown = JSON.parse(storedDraft);
    if (!isRequestFormValues(parsed)) {
      throw new Error('Draft pengajuan tiket tidak sesuai format.');
    }

    return {
      values: parsed,
      feedback: {
        type: 'info',
        message: 'Draft sebelumnya dipulihkan. Lampiran perlu dipilih kembali.',
      },
    };
  } catch (error) {
    return {
      values: EMPTY_FORM,
      feedback: {
        type: 'error',
        message: error instanceof Error ? error.message : 'Draft tidak dapat dibaca.',
      },
    };
  }
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return <span className="mt-1 block text-[11px] text-red-600">{children}</span>;
}

function PriorityCard({
  value,
  label,
  shortLabel,
  className,
  selected,
  onSelect,
}: {
  value: TicketPriority;
  label: string;
  shortLabel: string;
  className: string;
  selected: boolean;
  onSelect: (value: TicketPriority) => void;
}) {
  return (
    <label
      className={`flex min-h-[46px] cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[11px] transition ${
        selected
          ? 'border-[#0b69d1] bg-[#f1f7ff] ring-1 ring-[#0b69d1]/20'
          : 'border-[#dfe7f1] bg-white hover:border-[#9cb9dc]'
      }`}
    >
      <input
        type="radio"
        name="priority"
        value={value}
        checked={selected}
        onChange={() => onSelect(value)}
        className="h-3.5 w-3.5 accent-[#0b69d1]"
      />
      <span className={`font-semibold ${className}`}>
        {label} <span className="font-normal">/ {shortLabel}</span>
      </span>
    </label>
  );
}

function InfoCard({
  title,
  children,
  icon,
}: {
  title: string;
  children: ReactNode;
  icon: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#e3eaf3] bg-white p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-[13px] font-bold text-[#253754]">
        <span className="text-[#0b69d1]">{icon}</span>
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function RequestTicketPage() {
  const { createTicket } = useTickets();
  const { user } = useAuth();
  const [initialState] = useState(initializeForm);
  const [form, setForm] = useState(initialState.values);
  const [feedback, setFeedback] = useState<Feedback | null>(initialState.feedback);
  const [errors, setErrors] = useState<RequestFormErrors>({});
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateForm = <K extends keyof RequestFormValues>(
    key: K,
    value: RequestFormValues[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFeedback(null);
  };

  const handleTypeChange = (type: TicketType) => {
    setForm((current) => ({ ...current, type, category: '' }));
    setErrors((current) => ({ ...current, category: undefined }));
    setFeedback(null);
  };

  const insertMarkdown = (prefix: string, suffix: string, placeholder: string) => {
    const textarea = descriptionRef.current;
    const value = form.description;
    const start = textarea?.selectionStart ?? value.length;
    const end = textarea?.selectionEnd ?? value.length;
    const selectedText = value.slice(start, end);
    const replacement = `${prefix}${selectedText || placeholder}${suffix}`;
    const description = `${value.slice(0, start)}${replacement}${value.slice(end)}`;

    updateForm('description', description);
    requestAnimationFrame(() => {
      textarea?.focus();
      const cursor = start + prefix.length + (selectedText || placeholder).length;
      textarea?.setSelectionRange(cursor, cursor);
    });
  };

  const addFiles = (files: FileList | File[]) => {
    const accepted: { attachment: Attachment; file: File }[] = [];
    const rejected: string[] = [];
    let totalSize = attachments.reduce((total, attachment) => total + attachment.fileSize, 0);

    Array.from(files).forEach((file) => {
      const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
      const inferredType = extension === 'pdf'
        ? 'application/pdf'
        : extension === 'png'
          ? 'image/png'
          : extension === 'jpg' || extension === 'jpeg'
            ? 'image/jpeg'
            : '';
      const hasAllowedType = ALLOWED_FILE_EXTENSIONS.has(extension) &&
        ALLOWED_FILE_TYPES.has(inferredType) &&
        (!file.type || file.type === inferredType);

      if (!hasAllowedType) {
        rejected.push(`${file.name}: format harus PNG, JPG, atau PDF.`);
        return;
      }
      if (file.size <= 0 || file.size > MAX_ATTACHMENT_SIZE) {
        rejected.push(`${file.name}: ukuran file harus lebih dari 0 dan maksimal 10 MB.`);
        return;
      }
      if (attachments.length + accepted.length >= MAX_ATTACHMENT_COUNT) {
        rejected.push(`${file.name}: maksimal ${MAX_ATTACHMENT_COUNT} lampiran per tiket.`);
        return;
      }
      if (totalSize + file.size > MAX_TOTAL_ATTACHMENT_SIZE) {
        rejected.push(`${file.name}: total ukuran lampiran maksimal 30 MB.`);
        return;
      }

      accepted.push({
        attachment: {
          id: crypto.randomUUID(),
          fileName: file.name,
          fileSize: file.size,
          fileType: inferredType,
        },
        file,
      });
      totalSize += file.size;
    });

    if (accepted.length > 0) {
      setAttachments((current) => [...current, ...accepted.map(({ attachment }) => attachment)]);
      setAttachmentFiles((current) => [...current, ...accepted.map(({ file }) => file)]);
      setFileError('');
      setFeedback(null);
    }
    if (rejected.length > 0) setFileError(rejected.join(' '));
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(event.target.files ?? []);
    event.target.value = '';
  };

  const removeAttachment = (attachmentId: string) => {
    const attachmentIndex = attachments.findIndex((item) => item.id === attachmentId);
    if (attachmentIndex < 0) return;
    setAttachments((current) => current.filter((item) => item.id !== attachmentId));
    setAttachmentFiles((current) => current.filter((_, index) => index !== attachmentIndex));
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  };

  const saveDraft = () => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
      setFeedback({
        type: 'success',
        message: 'Draft berhasil disimpan di perangkat ini. Lampiran harus dipilih kembali setelah halaman dimuat ulang.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(error, 'Draft tidak dapat disimpan di perangkat ini.'),
      });
    }
  };

  const validateForm = (): RequestFormErrors => {
    const nextErrors: RequestFormErrors = {};
    if (!form.category) nextErrors.category = 'Pilih kategori layanan.';
    if (!form.subject.trim()) nextErrors.subject = 'Subject tiket wajib diisi.';
    else if (form.subject.trim().length > MAX_SUBJECT_LENGTH) {
      nextErrors.subject = `Subject maksimal ${MAX_SUBJECT_LENGTH} karakter.`;
    }
    if (!form.description.trim()) nextErrors.description = 'Deskripsi rinci wajib diisi.';
    if (!form.location.trim()) nextErrors.location = 'Lokasi kantor wajib diisi.';
    const phoneDigits = form.contactPhone.replace(/\D/g, '');
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      nextErrors.contactPhone = 'Masukkan nomor WhatsApp/HP yang valid.';
    }
    if (!form.priority) nextErrors.priority = 'Pilih tingkat prioritas.';
    if (
      form.procurementEnabled &&
      form.quantity &&
      (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 1)
    ) {
      nextErrors.quantity = 'Jumlah harus berupa bilangan bulat minimal 1.';
    }
    return nextErrors;
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateForm();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0 || !form.priority) {
      setFeedback({ type: 'error', message: 'Periksa kembali field wajib yang ditandai.' });
      return;
    }

    const requestDetails: CreateTicketInput['requestDetails'] = {
      assetId: form.assetId.trim() || undefined,
      location: form.location.trim(),
      contactPhone: form.contactPhone.trim(),
      ...(form.procurementEnabled
        ? {
            itemName: form.itemName.trim() || undefined,
            quantity: form.quantity ? Number(form.quantity) : undefined,
            reason: form.reason.trim() || undefined,
            estimatedNeededAt: form.estimatedNeededAt || undefined,
          }
        : {}),
    };

    if (!user) {
      setFeedback({ type: 'error', message: 'Sesi pengguna tidak ditemukan. Silakan masuk kembali.' });
      return;
    }

    setSubmitting(true);
    try {
      const ticket = await createTicket({
        subject: form.subject.trim(),
        description: form.description.trim(),
        type: form.type,
        category: form.category,
        priority: form.priority,
        requester: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
        requestDetails,
        attachments,
      }, attachmentFiles);

      let cleanupMessage = '';
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch (error) {
        cleanupMessage = ` Draft lokal tidak dapat dihapus: ${getErrorMessage(error, 'kesalahan penyimpanan lokal')}`;
      }

      setForm(EMPTY_FORM);
      setAttachments([]);
      setAttachmentFiles([]);
      setErrors({});
      setFileError('');
      setFeedback({
        type: 'success',
        message: `Tiket berhasil dikirim dengan ID ${ticket.ticketNumber}.${cleanupMessage}`,
        ticketNumber: ticket.ticketNumber,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(error, 'Tiket gagal disimpan. Silakan coba kembali.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 sm:py-8">
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-bold tracking-[-0.03em] text-[#12233f] sm:text-[25px]">
              Pengajuan Layanan Operasional &amp; Tiket
            </h1>
            <span className="rounded-full bg-[#eaf3ff] px-2.5 py-1 text-[10px] font-bold text-[#0b69d1]">
              Portal Pengguna
            </span>
          </div>
          <p className="mt-2 text-[12px] leading-5 text-slate-500">
            Pilih jenis layanan yang Anda butuhkan untuk mendapatkan respon cepat dari tim IT &amp; GA.
          </p>
        </div>

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`mb-5 flex items-start gap-3 rounded-lg border p-4 text-[12px] ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : feedback.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-blue-200 bg-blue-50 text-blue-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            ) : feedback.type === 'error' ? (
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
            ) : (
              <ShieldCheck size={17} className="mt-0.5 shrink-0" />
            )}
            <div className="flex-1">
              <p>{feedback.message}</p>
              {feedback.ticketNumber && (
                <Link
                  to="/dashboard"
                  className="mt-2 inline-flex items-center gap-1 font-bold underline underline-offset-2"
                >
                  Kembali ke Dashboard <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="rounded p-1 opacity-70 hover:opacity-100"
              aria-label="Tutup notifikasi"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_285px]">
          <form onSubmit={submitForm} noValidate className="min-w-0 space-y-4">
            <section className="grid gap-3 sm:grid-cols-2">
              {REQUEST_TYPES.map(({ value, title, description, Icon }) => {
                const selected = form.type === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleTypeChange(value)}
                    className={`relative flex min-h-[106px] items-start gap-3 rounded-xl border p-4 text-left transition ${
                      selected
                        ? 'border-[#0b69d1] bg-[#f3f8ff] ring-1 ring-[#0b69d1]/20'
                        : 'border-[#e3eaf3] bg-white hover:border-[#a9c5e6]'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        selected ? 'bg-[#e2efff] text-[#0b69d1]' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon size={17} />
                    </span>
                    <span className="pr-3">
                      <span className="block text-[12px] font-bold leading-4 text-[#253754]">
                        {title}
                      </span>
                      <span className="mt-1.5 block text-[10px] leading-[15px] text-slate-500">
                        {description}
                      </span>
                    </span>
                    {selected && (
                      <CheckCircle2
                        size={15}
                        className="absolute right-3 top-3 text-[#0b69d1]"
                      />
                    )}
                  </button>
                );
              })}
            </section>

            <section className="rounded-xl border border-[#e3eaf3] bg-white p-4 sm:p-5">
              <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <div>
                  <FormField
                    label="Kategori Layanan"
                    hint="Tentukan departemen pelaksana yang relevan."
                    icon={ClipboardList}
                  >
                    <select
                      id="ticket-category"
                      value={form.category}
                      onChange={(event) => {
                        updateForm('category', event.target.value);
                        setErrors((current) => ({ ...current, category: undefined }));
                      }}
                      aria-invalid={Boolean(errors.category)}
                      className="h-11 w-full appearance-none rounded-lg border border-[#d6e0ec] bg-white pl-10 pr-3 text-[13px] text-[#253754] outline-none focus:border-[#2d8be5] focus:ring-2 focus:ring-[#2d8be5]/10"
                    >
                      <option value="">Pilih kategori...</option>
                      {CATEGORIES[form.type].map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FieldError>{errors.category}</FieldError>
                </div>

                <div>
                  <label
                    htmlFor="ticket-asset-id"
                    className="flex items-center justify-between text-[13px] font-semibold text-[#253754]"
                  >
                    <span>ID Aset Terkait</span>
                    <span className="text-[10px] font-normal text-slate-400">Opsional</span>
                  </label>
                  <div className="relative mt-2">
                    <Barcode
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6e8aa7]"
                      size={15}
                    />
                    <TextInput
                      id="ticket-asset-id"
                      value={form.assetId}
                      onChange={(event) => updateForm('assetId', event.target.value)}
                      placeholder="Contoh: AST-NB-2024-889"
                      aria-label="ID Aset Terkait, opsional"
                    />
                  </div>
                  <span className="mt-1.5 block text-[11px] leading-4 text-slate-400">
                    Tercantum pada label barcode perangkat kerja Anda.
                  </span>
                </div>

                <div className="sm:col-span-2">
                  <FormField
                    label="Subjek Tiket"
                    hint={`Ringkasan singkat kendala maksimal ${MAX_SUBJECT_LENGTH} karakter.`}
                    icon={FileText}
                  >
                    <TextInput
                      id="ticket-subject"
                      value={form.subject}
                      maxLength={MAX_SUBJECT_LENGTH}
                      onChange={(event) => {
                        updateForm('subject', event.target.value);
                        setErrors((current) => ({ ...current, subject: undefined }));
                      }}
                      placeholder="Tuliskan ringkasan kendala atau kebutuhan"
                      aria-invalid={Boolean(errors.subject)}
                    />
                  </FormField>
                  <div className="mt-1 flex justify-between">
                    <FieldError>{errors.subject}</FieldError>
                    <span className="text-[10px] text-slate-400">
                      {form.subject.length}/{MAX_SUBJECT_LENGTH}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="ticket-description"
                    className="text-[13px] font-semibold text-[#253754]"
                  >
                    Deskripsi Rinci <span className="text-[#0b69d1]">*</span>
                  </label>
                    <div className="overflow-hidden rounded-lg border border-[#d6e0ec] focus-within:border-[#2d8be5] focus-within:ring-2 focus-within:ring-[#2d8be5]/10">
                      <div className="flex h-9 items-center gap-1 border-b border-[#e7edf5] bg-[#f8faff] px-2">
                        <button
                          type="button"
                          aria-label="Tebalkan teks"
                          onClick={() => insertMarkdown('**', '**', 'teks tebal')}
                          className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-[#0b69d1]"
                        >
                          <Bold size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Miringkan teks"
                          onClick={() => insertMarkdown('*', '*', 'teks miring')}
                          className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-[#0b69d1]"
                        >
                          <Italic size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Tambahkan item daftar"
                          onClick={() => insertMarkdown('- ', '', 'item daftar')}
                          className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-[#0b69d1]"
                        >
                          <List size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Tambahkan tautan"
                          onClick={() => insertMarkdown('[', '](url)', 'teks tautan')}
                          className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-[#0b69d1]"
                        >
                          <Link2 size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Format kode"
                          onClick={() => insertMarkdown('`', '`', 'kode')}
                          className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-[#0b69d1]"
                        >
                          <Code2 size={14} />
                        </button>
                        <span className="ml-auto text-[9px] font-medium text-slate-400">
                          Mendukung Markdown
                        </span>
                      </div>
                      <textarea
                        ref={descriptionRef}
                        id="ticket-description"
                        value={form.description}
                        onChange={(event) => {
                          updateForm('description', event.target.value);
                          setErrors((current) => ({ ...current, description: undefined }));
                        }}
                        rows={5}
                        placeholder="Jelaskan kronologi, pesan error, dan langkah yang sudah dicoba..."
                        aria-label="Deskripsi Rinci"
                        aria-invalid={Boolean(errors.description)}
                        className="w-full resize-y border-0 bg-white px-3 py-3 text-[12px] leading-5 text-[#253754] outline-none placeholder:text-slate-400"
                      />
                    </div>
                  <span className="mt-1.5 block text-[11px] leading-4 text-slate-400">
                    Jelaskan sedetail mungkin agar tim teknis dapat membawa suku cadang atau solusi yang tepat.
                  </span>
                  <FieldError>{errors.description}</FieldError>
                </div>

                <div>
                  <FormField
                    label="Lokasi / Kantor / Lantai"
                    hint="Sebutkan gedung dan area agar tim dapat menemukan lokasi."
                    icon={MapPin}
                  >
                    <TextInput
                      id="ticket-location"
                      value={form.location}
                      onChange={(event) => {
                        updateForm('location', event.target.value);
                        setErrors((current) => ({ ...current, location: undefined }));
                      }}
                      placeholder="Contoh: Gedung Cyber 2, Lantai 5 - Ruang ..."
                      aria-invalid={Boolean(errors.location)}
                    />
                  </FormField>
                  <FieldError>{errors.location}</FieldError>
                </div>

                <div>
                  <FormField
                    label="Kontak Karyawan (WhatsApp/HP)"
                    hint="Nomor yang dapat dihubungi tim support."
                    icon={Phone}
                  >
                    <TextInput
                      id="ticket-contact"
                      type="tel"
                      value={form.contactPhone}
                      onChange={(event) => {
                        updateForm('contactPhone', event.target.value);
                        setErrors((current) => ({ ...current, contactPhone: undefined }));
                      }}
                      placeholder="+62 812-3456-7890"
                      aria-invalid={Boolean(errors.contactPhone)}
                    />
                  </FormField>
                  <FieldError>{errors.contactPhone}</FieldError>
                </div>

                <fieldset className="sm:col-span-2">
                  <legend className="mb-2 text-[13px] font-semibold text-[#253754]">
                    Tingkat Prioritas Penanganan <span className="text-[#0b69d1]">*</span>
                  </legend>
                  <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
                    {PRIORITIES.map((priority) => (
                      <PriorityCard
                        key={priority.value}
                        {...priority}
                        selected={form.priority === priority.value}
                        onSelect={(value) => {
                          updateForm('priority', value);
                          setErrors((current) => ({ ...current, priority: undefined }));
                        }}
                      />
                    ))}
                  </div>
                  <FieldError>{errors.priority}</FieldError>
                </fieldset>
              </div>
            </section>

            <section className="rounded-xl border border-[#e3eaf3] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-[13px] font-bold text-[#253754]">
                    Area Khusus Permintaan Barang
                  </h2>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Aktifkan formulir ini jika tiket melibatkan pengadaan unit baru.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.procurementEnabled}
                  aria-label="Aktifkan detail permintaan barang"
                  onClick={() => updateForm('procurementEnabled', !form.procurementEnabled)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                    form.procurementEnabled ? 'bg-[#0b69d1]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                      form.procurementEnabled ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              {form.procurementEnabled && (
                <div className="mt-4 grid gap-4 border-t border-[#edf1f6] pt-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="block text-[12px] font-semibold text-[#253754]">
                      Nama Barang / Spesifikasi
                    </span>
                    <input
                      id="ticket-item-name"
                      value={form.itemName}
                      onChange={(event) => updateForm('itemName', event.target.value)}
                      placeholder="Contoh: Replacement NVMe SSD 1TB & Enclosure"
                      className="mt-2 h-11 w-full rounded-lg border border-[#d6e0ec] bg-white px-3 text-[12px] text-[#253754] outline-none focus:border-[#2d8be5] focus:ring-2 focus:ring-[#2d8be5]/10"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[12px] font-semibold text-[#253754]">
                      Jumlah / Quantity
                    </span>
                    <input
                      id="ticket-quantity"
                      type="number"
                      min="1"
                      step="1"
                      value={form.quantity}
                      onChange={(event) => updateForm('quantity', event.target.value)}
                      placeholder="1"
                      className="mt-2 h-11 w-full rounded-lg border border-[#d6e0ec] bg-white px-3 text-[12px] text-[#253754] outline-none focus:border-[#2d8be5] focus:ring-2 focus:ring-[#2d8be5]/10"
                    />
                    <FieldError>{errors.quantity}</FieldError>
                  </label>
                  <label className="block">
                    <span className="block text-[12px] font-semibold text-[#253754]">Alasan Kebutuhan</span>
                    <input
                      id="ticket-reason"
                      value={form.reason}
                      onChange={(event) => updateForm('reason', event.target.value)}
                      placeholder="Jelaskan alasan pengajuan"
                      className="mt-2 h-11 w-full rounded-lg border border-[#d6e0ec] bg-white px-3 text-[12px] text-[#253754] outline-none focus:border-[#2d8be5] focus:ring-2 focus:ring-[#2d8be5]/10"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[12px] font-semibold text-[#253754]">
                      Estimasi Tanggal Dibutuhkan
                    </span>
                    <span className="relative mt-2 block">
                      <CalendarDays
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6e8aa7]"
                        size={15}
                      />
                      <TextInput
                        type="date"
                        value={form.estimatedNeededAt}
                        onChange={(event) => updateForm('estimatedNeededAt', event.target.value)}
                        aria-label="Estimasi Tanggal Dibutuhkan"
                      />
                    </span>
                  </label>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[#e3eaf3] bg-white p-4 sm:p-5">
              <h2 className="text-[13px] font-bold text-[#253754]">
                Unggah Lampiran Pendukung
              </h2>
              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={handleDrop}
                className="mt-3 rounded-xl border border-dashed border-[#cbd8e8] bg-[#fbfdff] px-4 py-6 text-center transition hover:border-[#6da5e5] hover:bg-[#f5faff]"
              >
                <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#eaf3ff] text-[#0b69d1]">
                  <UploadCloud size={18} />
                </span>
                <p className="mt-2 text-[11px] font-semibold text-[#253754]">
                  Tarik foto kerusakan, screenshot error, atau dokumen PDF di sini
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  PNG, JPG, atau PDF · maks. 10 MB per berkas · total 30 MB · maks. 10 berkas
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.pdf"
                  multiple
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Pilih lampiran pendukung"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 rounded-md border border-[#cbd8e8] bg-white px-3 py-1.5 text-[10px] font-semibold text-[#0b69d1] hover:bg-blue-50"
                >
                  Pilih Berkas dari Komputer
                </button>
              </div>
              {fileError && (
                <p role="alert" className="mt-2 text-[11px] text-red-600">
                  {fileError}
                </p>
              )}
              {attachments.length > 0 && (
                <ul className="mt-3 space-y-2" aria-label="Lampiran terpilih">
                  {attachments.map((attachment) => (
                    <li
                      key={attachment.id}
                      className="flex items-center gap-2 rounded-lg border border-[#e3eaf3] px-3 py-2 text-[11px]"
                    >
                      <Paperclip size={14} className="shrink-0 text-[#0b69d1]" />
                      <span className="min-w-0 flex-1 truncate font-medium text-[#253754]">
                        {attachment.fileName}
                      </span>
                      <span className="shrink-0 text-slate-400">
                        {formatFileSize(attachment.fileSize)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Hapus lampiran ${attachment.fileName}`}
                        onClick={() => removeAttachment(attachment.id)}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="flex flex-col-reverse gap-3 pb-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={saveDraft}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#d6e0ec] bg-white px-4 text-[12px] font-semibold text-[#253754] hover:bg-slate-50"
              >
                <Save size={15} /> Simpan Draft
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0b69d1] px-5 text-[12px] font-bold text-white shadow-[0_6px_14px_rgba(11,105,209,0.2)] transition hover:bg-[#095cad] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{submitting ? 'Mengirim...' : 'Kirim Tiket Sekarang'}</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </form>

          <aside className="space-y-4">
            <InfoCard title="SLA & Respon Cepat" icon={<ShieldCheck size={16} />}>
              <p className="text-[10px] leading-4 text-slate-500">
                Prioritas membantu tim menentukan urutan penanganan tiket.
              </p>
              <ul className="mt-3 space-y-2">
                {[
                  ['URGENT', 'Urgent (Kritis)', 'border-red-200 bg-red-50 text-red-700'],
                  ['HIGH', 'Tinggi (High)', 'border-orange-200 bg-orange-50 text-orange-700'],
                  ['LOW', 'Sedang & Rendah', 'border-slate-200 bg-slate-50 text-slate-600'],
                ].map(([key, label, style]) => (
                  <li
                    key={key}
                    className={`rounded-md border px-2.5 py-2 text-[10px] font-semibold ${style}`}
                  >
                    {label}
                  </li>
                ))}
              </ul>
            </InfoCard>

            <InfoCard title="Tips Pengajuan" icon={<AlertCircle size={16} />}>
              <ul className="space-y-3 text-[10px] leading-[15px] text-slate-500">
                <li className="flex gap-2">
                  <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#0b69d1]" />
                  Sertakan nomor aset untuk mempercepat diagnosis dan pemeliharaan perangkat.
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#0b69d1]" />
                  Lampirkan screenshot atau pesan error untuk membantu proses diagnosa.
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#0b69d1]" />
                  Pastikan lokasi unit sudah akurat agar tim dapat menemukan area penanganan.
                </li>
              </ul>
            </InfoCard>

            <section className="rounded-xl border border-[#cfe0f4] bg-[#eef6ff] p-4">
              <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#0b69d1]">
                Duty Support PIC
              </p>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0b69d1]">
                  <Package size={16} />
                </span>
                <div>
                  <p className="text-[11px] font-bold text-[#253754]">Tim IT &amp; General Affairs</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">Support operasional Fixora</p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

function formatFileSize(fileSize: number): string {
  if (fileSize >= 1024 * 1024) return `${(fileSize / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(fileSize / 1024))} KB`;
}
