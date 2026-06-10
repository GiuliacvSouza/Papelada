/**
 * Password validation rules and real-time feedback.
 */

export interface PasswordRequirement {
  key: string;
  label: string;
  validate: (value: string) => boolean;
}

export const PASSWORD_REQUIREMENTS: PasswordRequirement[] = [
  {
    key: 'minLength',
    label: 'Pelo menos 8 caracteres',
    validate: (v: string) => v.length >= 8,
  },
  {
    key: 'uppercase',
    label: 'Uma letra maiúscula',
    validate: (v: string) => /[A-Z]/.test(v),
  },
  {
    key: 'lowercase',
    label: 'Uma letra minúscula',
    validate: (v: string) => /[a-z]/.test(v),
  },
  {
    key: 'number',
    label: 'Um número',
    validate: (v: string) => /[0-9]/.test(v),
  },
  {
    key: 'special',
    label: 'Um símbolo especial',
    validate: (v: string) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(v),
  },
];

/**
 * Returns all requirements with their current validation status.
 */
export function checkPasswordRequirements(password: string): { key: string; label: string; passed: boolean }[] {
  return PASSWORD_REQUIREMENTS.map(req => ({
    key: req.key,
    label: req.label,
    passed: req.validate(password),
  }));
}

/**
 * Returns true only if ALL password requirements are met.
 */
export function isPasswordStrong(password: string): boolean {
  return PASSWORD_REQUIREMENTS.every(req => req.validate(password));
}