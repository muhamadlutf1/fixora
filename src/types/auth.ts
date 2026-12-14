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
