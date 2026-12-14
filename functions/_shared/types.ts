export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
}

export interface D1PreparedStatement {
  bind(...values: (string | number | null)[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface AssetBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  ASSETS: AssetBinding;
  FIXORA_ALLOWED_EMAIL_DOMAINS?: string;
}

export interface ApiContext {
  request: Request;
  env: Env;
  params: Record<string, string>;
}

export type ApiHandler = (context: ApiContext) => Response | Promise<Response>;

export interface User {
  id: string;
  employeeId: string;
  email: string;
  name: string;
  department: string;
  jobTitle: string;
  phone: string;
  role: 'EMPLOYEE' | 'SUPPORT';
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
  role: 'EMPLOYEE' | 'SUPPORT';
}

export interface TicketRow {
  id: string;
  ticket_number: string;
  requester_id: string;
  status: string;
  submitted_at: string;
  updated_at: string;
  data_json: string;
}
