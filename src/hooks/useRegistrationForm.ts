import { useState } from 'react';
import type { RegistrationFormValues } from '../types/forms';

const initialValues: RegistrationFormValues = {
  fullName: '',
  employeeId: '',
  email: '',
  department: '',
  jobTitle: '',
  phone: '',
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
