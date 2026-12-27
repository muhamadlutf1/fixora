export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta?: { changes?: number };
}

export interface D1PreparedStatement {
  bind(...values: (string | number | null)[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(
    statements: D1PreparedStatement[],
  ): Promise<D1Result<T>[]>;
}

export interface R2ObjectBody {
  body: ReadableStream<Uint8Array>;
  size: number;
}

export interface R2Bucket {
  put(
    key: string,
    value: ReadableStream<Uint8Array>,
    options: { httpMetadata: { contentType: string } },
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBody | null>;
  delete(key: string): Promise<void>;
}

export interface AssetBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  ATTACHMENTS: R2Bucket;
  ASSETS: AssetBinding;
  FIXORA_ALLOWED_EMAIL_DOMAINS?: string;
}

export interface ApiContext {
  request: Request;
  env: Env;
  params: Record<string, string>;
}

export type ApiHandler = (context: ApiContext) => Response | Promise<Response>;

export type UserRole = 'EMPLOYEE' | 'ADMIN' | 'IT_GA' | 'SUPER_ADMIN';

export interface User {
  id: string;
  employeeId: string;
  email: string;
  name: string;
  department: string;
  jobTitle: string;
  phone: string;
  role: UserRole;
}

export interface UserRow {
  id: string;
  employee_id: string;
  email: string;
  full_name: string;
  department: string;
  job_title: string;
  phone: string;
  password_salt: string;
  password_hash: string;
  password_iterations: number;
  role: UserRole;
}

export interface TicketRow {
  id: string;
  ticket_number: string;
  requester_id: string;
  status: string;
  submitted_at: string;
  updated_at: string;
  data_json: string;
  assigned_to: string | null;
  assigned_team: string | null;
  awaiting_role: UserRole | null;
}

export interface TicketComment {
  id: string;
  message: string;
  sender: string;
  senderRole: UserRole | 'SUPPORT';
  userId?: string;
  createdAt: string;
}

export interface TicketActivity {
  id: string;
  status: string;
  description: string;
  createdAt: string;
  createdBy: string;
  actorId: string;
  actorRole: UserRole;
  action: string;
  previousStatus?: string;
  newStatus: string;
}

export interface TicketData extends Record<string, unknown> {
  id: string;
  ticketNumber: string;
  status: string;
  updatedAt: string;
  submittedAt: string;
  requester: { id: string; name: string; email: string };
  assignedTo?: string;
  assignedTeam?: string;
  awaitingRole?: UserRole;
  reviewedBy?: string;
  approvedBy?: string;
  forwardedBy?: string;
  resolvedBy?: string;
  closedBy?: string;
  timeline: TicketActivity[];
  comments: TicketComment[];
  attachments: TicketAttachment[];
}

export interface TicketAttachment {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  url?: string;
  storageKey?: string;
}
