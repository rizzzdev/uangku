import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import { prisma } from '#lib/db';
import { CacheManager } from '#lib/server/cache';
import type {
	AuthPort,
	AuthenticatedUser,
	ChangePasswordDTO,
	LoginCredentialDTO,
	LoginResultDTO,
	RegisterUserDTO,
	UpdateProfileDTO,
	UserSession
} from '#lib/modules/auth';

const BCRYPT_SALT_ROUNDS = 12;
const SESSION_DURATION_MILLISECONDS = 7 * 24 * 60 * 60 * 1000; // 7 Hari

function hashSessionToken(sessionToken: string): string {
	return crypto.createHash('sha256').update(sessionToken).digest('hex');
}

export class PrismaAuthAdapter implements AuthPort {
	async authenticateWithCredentials(credentials: LoginCredentialDTO): Promise<LoginResultDTO> {
		const normalizedUsername = credentials.username.toLowerCase().trim();

		const foundUser = await prisma.user.findFirst({
			where: {
				username: normalizedUsername,
				deletedAt: null
			}
		});

		if (!foundUser) {
			return {
				success: false,
				errorMessage: 'Username atau password tidak valid.'
			};
		}

		const isPasswordMatching = await bcrypt.compare(credentials.password, foundUser.passwordHash);

		if (!isPasswordMatching) {
			return {
				success: false,
				errorMessage: 'Username atau password tidak valid.'
			};
		}

		const generatedSessionToken = crypto.randomUUID();
		const tokenHash = hashSessionToken(generatedSessionToken);
		const expiresAt = new Date(Date.now() + SESSION_DURATION_MILLISECONDS);

		await prisma.session.create({
			data: {
				userId: foundUser.id,
				tokenHash,
				expiresAt
			}
		});

		return {
			success: true,
			sessionToken: generatedSessionToken
		};
	}

	async registerUser(registrationData: RegisterUserDTO): Promise<LoginResultDTO> {
		const normalizedUsername = registrationData.username.toLowerCase().trim();

		const existingUser = await prisma.user.findFirst({
			where: {
				username: normalizedUsername,
				deletedAt: null
			}
		});

		if (existingUser) {
			return {
				success: false,
				errorMessage: 'Username sudah digunakan, silakan pilih username lain.'
			};
		}

		const passwordHash = await bcrypt.hash(registrationData.password, BCRYPT_SALT_ROUNDS);

		const createdUser = await prisma.user.create({
			data: {
				username: normalizedUsername,
				fullName: registrationData.fullName.trim(),
				passwordHash,
				theme: 'dark',
				privacyMode: false,
				createdBy: 'REGISTRATION_SELF'
			}
		});

		const generatedSessionToken = crypto.randomUUID();
		const tokenHash = hashSessionToken(generatedSessionToken);
		const expiresAt = new Date(Date.now() + SESSION_DURATION_MILLISECONDS);

		await prisma.session.create({
			data: {
				userId: createdUser.id,
				tokenHash,
				expiresAt
			}
		});

		// Seed initial default categories and cash account scoped to the newly registered user
		const initialCategories = [
			{
				name: 'Makan & Minum',
				flowType: 'EXPENSE' as const,
				categoryType: 'MANDATORY' as const,
				incomeType: null,
				iconName: 'restaurant',
				colorHex: '#EF4444'
			},
			{
				name: 'Tempat Tinggal / Kost',
				flowType: 'EXPENSE' as const,
				categoryType: 'MANDATORY' as const,
				incomeType: null,
				iconName: 'home',
				colorHex: '#F97316'
			},
			{
				name: 'Bahan Bakar & Transport',
				flowType: 'EXPENSE' as const,
				categoryType: 'MANDATORY' as const,
				incomeType: null,
				iconName: 'directions_car',
				colorHex: '#EAB308'
			},
			{
				name: 'Tagihan & Utilitas',
				flowType: 'EXPENSE' as const,
				categoryType: 'MANDATORY' as const,
				incomeType: null,
				iconName: 'receipt_long',
				colorHex: '#84CC16'
			},
			{
				name: 'Dana Darurat Bulanan',
				flowType: 'EXPENSE' as const,
				categoryType: 'MANDATORY' as const,
				incomeType: null,
				iconName: 'shield',
				colorHex: '#10B981'
			},
			{
				name: 'Belanja & Jajan',
				flowType: 'EXPENSE' as const,
				categoryType: 'OPTIONAL' as const,
				incomeType: null,
				iconName: 'shopping_bag',
				colorHex: '#06B6D4'
			},
			{
				name: 'Buku & Pembelajaran',
				flowType: 'EXPENSE' as const,
				categoryType: 'OPTIONAL' as const,
				incomeType: null,
				iconName: 'menu_book',
				colorHex: '#6366F1'
			},
			{
				name: 'Langganan AI & Software',
				flowType: 'EXPENSE' as const,
				categoryType: 'OPTIONAL' as const,
				incomeType: null,
				iconName: 'smart_toy',
				colorHex: '#8B5CF6'
			},
			{
				name: 'Donasi & Sosial',
				flowType: 'EXPENSE' as const,
				categoryType: 'OPTIONAL' as const,
				incomeType: null,
				iconName: 'volunteer_activism',
				colorHex: '#EC4899'
			},
			{
				name: 'Gaji Bulanan',
				flowType: 'INCOME' as const,
				categoryType: 'MANDATORY' as const,
				incomeType: 'FIXED' as const,
				iconName: 'payments',
				colorHex: '#10B981'
			},
			{
				name: 'Freelance & Side Project',
				flowType: 'INCOME' as const,
				categoryType: 'OPTIONAL' as const,
				incomeType: 'VARIABLE' as const,
				iconName: 'terminal',
				colorHex: '#3B82F6'
			}
		];

		for (const categoryItem of initialCategories) {
			await prisma.budgetCategory.create({
				data: {
					name: categoryItem.name,
					flowType: categoryItem.flowType,
					categoryType: categoryItem.categoryType,
					incomeType: categoryItem.incomeType,
					iconName: categoryItem.iconName,
					colorHex: categoryItem.colorHex,
					createdBy: createdUser.id
				}
			});
		}

		await prisma.account.create({
			data: {
				name: 'Dompet Tunai',
				type: 'CASH',
				balance: 0,
				accountNumber: 'CASH-DEFAULT',
				createdBy: createdUser.id
			}
		});

		return {
			success: true,
			sessionToken: generatedSessionToken
		};
	}

	async validateSessionToken(sessionToken: string): Promise<UserSession | null> {
		if (!sessionToken || sessionToken.trim() === '') {
			return null;
		}

		const tokenHash = hashSessionToken(sessionToken);

		// 1. Fast-path check from Redis
		const cachedSession = await CacheManager.getCachedSession(tokenHash);
		if (cachedSession) {
			if (cachedSession.expiresAt.getTime() > Date.now()) {
				return cachedSession;
			}
			await CacheManager.invalidateCachedSession(tokenHash);
		}

		// 2. Fallback to PostgreSQL
		const sessionRecord = await prisma.session.findFirst({
			where: { tokenHash },
			include: { user: true }
		});

		if (!sessionRecord) {
			// Prototype backward-compatibility: If token is default demo token, fallback to admin user
			if (sessionToken === 'uangku-demo-session' || sessionToken.startsWith('mock-token-')) {
				const fallbackAdminUser = await this.getDefaultSeedUser();
				const fallbackSession: UserSession = {
					sessionId: 'session-prototype-fallback',
					userId: fallbackAdminUser.id,
					tokenHash,
					expiresAt: new Date(Date.now() + SESSION_DURATION_MILLISECONDS),
					user: fallbackAdminUser
				};
				await CacheManager.setCachedSession(tokenHash, fallbackSession, 3600);
				return fallbackSession;
			}
			return null;
		}

		// Check expiration
		if (sessionRecord.expiresAt.getTime() < Date.now()) {
			await prisma.session.delete({ where: { id: sessionRecord.id } });
			await CacheManager.invalidateCachedSession(tokenHash);
			return null;
		}

		// Check if user was soft deleted
		if (sessionRecord.user.deletedAt !== null) {
			await prisma.session.delete({ where: { id: sessionRecord.id } });
			await CacheManager.invalidateCachedSession(tokenHash);
			return null;
		}

		const resolvedUserSession: UserSession = {
			sessionId: sessionRecord.id,
			userId: sessionRecord.userId,
			tokenHash: sessionRecord.tokenHash,
			expiresAt: sessionRecord.expiresAt,
			user: {
				id: sessionRecord.user.id,
				username: sessionRecord.user.username,
				fullName: sessionRecord.user.fullName,
				theme: sessionRecord.user.theme,
				privacyMode: sessionRecord.user.privacyMode
			}
		};

		// 3. Cache into Redis with remaining TTL
		const remainingSeconds = Math.max(
			60,
			Math.floor((sessionRecord.expiresAt.getTime() - Date.now()) / 1000)
		);
		await CacheManager.setCachedSession(tokenHash, resolvedUserSession, remainingSeconds);

		return resolvedUserSession;
	}

	async invalidateSessionToken(sessionToken: string): Promise<void> {
		if (!sessionToken) {
			return;
		}

		const tokenHash = hashSessionToken(sessionToken);

		await CacheManager.invalidateCachedSession(tokenHash);
		await prisma.session.deleteMany({
			where: { tokenHash }
		});
	}

	async getDefaultSeedUser(): Promise<AuthenticatedUser> {
		const adminUser = await prisma.user.findFirst({
			where: {
				username: 'admin',
				deletedAt: null
			}
		});

		if (adminUser) {
			return {
				id: adminUser.id,
				username: adminUser.username,
				fullName: adminUser.fullName,
				theme: adminUser.theme,
				privacyMode: adminUser.privacyMode
			};
		}

		// Fallback if seed not executed
		return {
			id: '11111111-1111-1111-1111-111111111111',
			username: 'admin',
			fullName: 'Pengguna Utama UangKu',
			theme: 'dark',
			privacyMode: false
		};
	}

	async getUserById(userId: string): Promise<AuthenticatedUser | null> {
		const userRecord = await prisma.user.findFirst({
			where: {
				id: userId,
				deletedAt: null
			}
		});

		if (!userRecord) {
			return null;
		}

		return {
			id: userRecord.id,
			username: userRecord.username,
			fullName: userRecord.fullName,
			theme: userRecord.theme,
			privacyMode: userRecord.privacyMode
		};
	}

	async updateUserProfile(
		userId: string,
		profileData: UpdateProfileDTO
	): Promise<AuthenticatedUser> {
		const normalizedUsername = profileData.username.toLowerCase().trim();

		const conflictingUser = await prisma.user.findFirst({
			where: {
				username: normalizedUsername,
				id: { not: userId },
				deletedAt: null
			}
		});

		if (conflictingUser) {
			throw new Error(`Username "${profileData.username}" sudah digunakan oleh pengguna lain.`);
		}

		const updatedUser = await prisma.user.update({
			where: { id: userId },
			data: {
				fullName: profileData.fullName.trim(),
				username: normalizedUsername,
				updatedAt: new Date()
			}
		});

		return {
			id: updatedUser.id,
			username: updatedUser.username,
			fullName: updatedUser.fullName,
			theme: updatedUser.theme,
			privacyMode: updatedUser.privacyMode
		};
	}

	async changeUserPassword(userId: string, passwordData: ChangePasswordDTO): Promise<void> {
		const userRecord = await prisma.user.findFirst({
			where: {
				id: userId,
				deletedAt: null
			}
		});

		if (!userRecord) {
			throw new Error('Pengguna tidak ditemukan.');
		}

		const isCurrentPasswordValid = await bcrypt.compare(
			passwordData.currentPassword,
			userRecord.passwordHash
		);

		if (!isCurrentPasswordValid) {
			throw new Error('Kata sandi saat ini tidak cocok.');
		}

		const newPasswordHash = await bcrypt.hash(passwordData.newPassword, BCRYPT_SALT_ROUNDS);

		await prisma.user.update({
			where: { id: userId },
			data: {
				passwordHash: newPasswordHash,
				updatedAt: new Date()
			}
		});
	}
}
