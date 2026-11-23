import { z } from 'zod';

export const loginCredentialSchema = z.object({
  username: z
    .string()
    .min(3, { message: 'Username minimal 3 karakter.' })
    .max(50, { message: 'Username maksimal 50 karakter.' }),
  password: z
    .string()
    .min(4, { message: 'Password minimal 4 karakter.' })
});

export const registerUserSchema = z
  .object({
    fullName: z
      .string()
      .min(2, { message: 'Nama lengkap minimal 2 karakter.' })
      .max(100, { message: 'Nama lengkap maksimal 100 karakter.' }),
    username: z
      .string()
      .min(3, { message: 'Username minimal 3 karakter.' })
      .max(50, { message: 'Username maksimal 50 karakter.' })
      .regex(/^[a-zA-Z0-9_]+$/, { message: 'Username hanya boleh berupa huruf, angka, dan underscore.' }),
    email: z.string().email({ message: 'Format alamat email tidak valid.' }),
    password: z.string().min(6, { message: 'Password minimal 6 karakter.' }),
    confirmPassword: z.string().min(6, { message: 'Konfirmasi password minimal 6 karakter.' })
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi password tidak cocok dengan password.',
    path: ['confirmPassword']
  });

export type LoginCredentialDTO = z.infer<typeof loginCredentialSchema>;
export type RegisterUserDTO = z.infer<typeof registerUserSchema>;
