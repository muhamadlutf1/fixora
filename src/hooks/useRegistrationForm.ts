import { useState } from 'react';
import type { RegistrationFormValues } from '../types/forms';

const initialValues: RegistrationFormValues = {
  fullName: 'Ahmad Rizky',
  employeeId: 'EMP-2026-001',
  email: 'ahmad.rizky@fixora-corp.com',
  department: '',
  jobTitle: 'IT Support Specialist',
  phone: '+62 812-3456-7890',
  password: '',
  confirmation: '',
  acceptedTerms: false,
};

export function useRegistrationForm() {
  const [values, setValues] = useState(initialValues);
  const update = <K extends keyof RegistrationFormValues>(
    key: K,
    value: RegistrationFormValues[K],
  ) => setValues((current) => ({ ...current, [key]: value }));

  return { values, update };
}
