import { z } from 'zod';

export const loginCredentialSchema = z.object({
	username: z
		.string()
		.min(3, { message: 'Username minimal 3 karakter.' })
		.max(50, { message: 'Username maksimal 50 karakter.' }),
	password: z.string().min(4, { message: 'Password minimal 4 karakter.' })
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
			.regex(/^[a-zA-Z0-9_]+$/, {
				message: 'Username hanya boleh berupa huruf, angka, dan underscore.'
			}),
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

export const updateProfileSchema = z.object({
	fullName: z
		.string()
		.min(2, { message: 'Nama lengkap minimal 2 karakter.' })
		.max(100, { message: 'Nama lengkap maksimal 100 karakter.' }),
	username: z
		.string()
		.min(3, { message: 'Username minimal 3 karakter.' })
		.max(50, { message: 'Username maksimal 50 karakter.' })
		.regex(/^[a-zA-Z0-9_]+$/, {
			message: 'Username hanya boleh berupa huruf, angka, dan underscore.'
		})
});

export const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, { message: 'Kata sandi saat ini wajib diisi.' }),
		newPassword: z.string().min(8, { message: 'Kata sandi baru minimal 8 karakter.' }),
		confirmPassword: z.string().min(8, { message: 'Konfirmasi kata sandi minimal 8 karakter.' })
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: 'Konfirmasi kata sandi baru tidak cocok.',
		path: ['confirmPassword']
	})
	.refine((data) => data.currentPassword !== data.newPassword, {
		message: 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini.',
		path: ['newPassword']
	});

export type UpdateProfileDTO = z.infer<typeof updateProfileSchema>;
export type ChangePasswordDTO = z.infer<typeof changePasswordSchema>;
