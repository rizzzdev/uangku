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

interface StoredUserAccount {
	user: AuthenticatedUser;
	passwordPlainText: string;
}

export class InMemoryAuthAdapter implements AuthPort {
	private readonly seedUser: AuthenticatedUser = {
		id: 'user-default-seed-id-001',
		username: 'demo',
		fullName: 'Demo User',
		theme: 'dark',
		privacyMode: false
	};

	private readonly usersStore: Map<string, StoredUserAccount> = new Map([
		[
			'demo',
			{
				user: {
					id: 'user-default-seed-id-001',
					username: 'demo',
					fullName: 'Demo User',
					theme: 'dark',
					privacyMode: false
				},
				passwordPlainText: 'demo'
			}
		]
	]);

	private readonly activeSessions: Map<string, UserSession> = new Map();

	async authenticateWithCredentials(credentials: LoginCredentialDTO): Promise<LoginResultDTO> {
		const normalizedUsername = credentials.username.toLowerCase();
		const existingAccount = this.usersStore.get(normalizedUsername);

		if (!existingAccount || existingAccount.passwordPlainText !== credentials.password) {
			return {
				success: false,
				errorMessage: 'Username atau password tidak valid.'
			};
		}

		const generatedSessionToken = `mock-token-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
		const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

		const sessionRecord: UserSession = {
			sessionId: `session-${Date.now()}`,
			userId: existingAccount.user.id,
			tokenHash: generatedSessionToken,
			expiresAt,
			user: existingAccount.user
		};

		this.activeSessions.set(generatedSessionToken, sessionRecord);

		return {
			success: true,
			sessionToken: generatedSessionToken
		};
	}

	async registerUser(registrationData: RegisterUserDTO): Promise<LoginResultDTO> {
		const normalizedUsername = registrationData.username.toLowerCase();

		if (this.usersStore.has(normalizedUsername)) {
			return {
				success: false,
				errorMessage: 'Username sudah digunakan, silakan pilih username lain.'
			};
		}

		const newUserRecord: AuthenticatedUser = {
			id: `user-${Date.now()}`,
			username: normalizedUsername,
			fullName: registrationData.fullName.trim(),
			theme: 'dark',
			privacyMode: false
		};

		this.usersStore.set(normalizedUsername, {
			user: newUserRecord,
			passwordPlainText: registrationData.password
		});

		const generatedSessionToken = `mock-token-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
		const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

		const sessionRecord: UserSession = {
			sessionId: `session-${Date.now()}`,
			userId: newUserRecord.id,
			tokenHash: generatedSessionToken,
			expiresAt,
			user: newUserRecord
		};

		this.activeSessions.set(generatedSessionToken, sessionRecord);

		return {
			success: true,
			sessionToken: generatedSessionToken
		};
	}

	async validateSessionToken(sessionToken: string): Promise<UserSession | null> {
		const sessionRecord = this.activeSessions.get(sessionToken);
		if (!sessionRecord) {
			// Auto-fallback: if valid mock token format or default prototype mode, restore demo session
			if (sessionToken.startsWith('mock-token-') || sessionToken === 'uangku-demo-session') {
				const fallbackSession: UserSession = {
					sessionId: 'session-demo-fallback',
					userId: this.seedUser.id,
					tokenHash: sessionToken,
					expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
					user: this.seedUser
				};
				this.activeSessions.set(sessionToken, fallbackSession);
				return fallbackSession;
			}
			return null;
		}

		if (new Date() > sessionRecord.expiresAt) {
			this.activeSessions.delete(sessionToken);
			return null;
		}

		return sessionRecord;
	}

	async invalidateSessionToken(sessionToken: string): Promise<void> {
		this.activeSessions.delete(sessionToken);
	}

	async getDefaultSeedUser(): Promise<AuthenticatedUser> {
		return this.seedUser;
	}

	async getUserById(userId: string): Promise<AuthenticatedUser | null> {
		for (const storedAccount of this.usersStore.values()) {
			if (storedAccount.user.id === userId) {
				return { ...storedAccount.user };
			}
		}
		if (userId === this.seedUser.id) {
			return { ...this.seedUser };
		}
		return null;
	}

	async updateUserProfile(
		userId: string,
		profileData: UpdateProfileDTO
	): Promise<AuthenticatedUser> {
		const normalizedUsername = profileData.username.toLowerCase().trim();

		for (const [existingUsername, storedAccount] of this.usersStore.entries()) {
			if (existingUsername === normalizedUsername && storedAccount.user.id !== userId) {
				throw new Error(`Username "${profileData.username}" sudah digunakan oleh pengguna lain.`);
			}
		}

		let matchedAccount: StoredUserAccount | null = null;
		for (const storedAccount of this.usersStore.values()) {
			if (storedAccount.user.id === userId) {
				matchedAccount = storedAccount;
				break;
			}
		}

		if (!matchedAccount) {
			if (userId === this.seedUser.id) {
				this.seedUser.fullName = profileData.fullName.trim();
				this.seedUser.username = normalizedUsername;
				return { ...this.seedUser };
			}
			throw new Error('Pengguna tidak ditemukan.');
		}

		matchedAccount.user.fullName = profileData.fullName.trim();
		matchedAccount.user.username = normalizedUsername;
		return { ...matchedAccount.user };
	}

	async changeUserPassword(userId: string, passwordData: ChangePasswordDTO): Promise<void> {
		let matchedAccount: StoredUserAccount | null = null;
		for (const storedAccount of this.usersStore.values()) {
			if (storedAccount.user.id === userId) {
				matchedAccount = storedAccount;
				break;
			}
		}

		if (!matchedAccount) {
			throw new Error('Pengguna tidak ditemukan.');
		}

		if (matchedAccount.passwordPlainText !== passwordData.currentPassword) {
			throw new Error('Kata sandi saat ini tidak cocok.');
		}

		matchedAccount.passwordPlainText = passwordData.newPassword;
	}
}
