export const USER_ROLES = ['EMPLOYEE', 'ADMIN', 'IT_GA', 'SUPER_ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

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

export interface RegisterInput {
  fullName: string;
  employeeId: string;
  email: string;
  department: string;
  jobTitle: string;
  phone: string;
  password: string;
  acceptedTerms: boolean;
}
