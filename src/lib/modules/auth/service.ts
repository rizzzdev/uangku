import type { AuthPort } from './port';
import type { AuthenticatedUser, UserSession } from './types';
import type {
	ChangePasswordDTO,
	LoginCredentialDTO,
	LoginResultDTO,
	RegisterUserDTO,
	UpdateProfileDTO
} from './dto';
import {
	changePasswordSchema,
	loginCredentialSchema,
	registerUserSchema,
	updateProfileSchema
} from './validator';

export class AuthService {
	private readonly authenticationPort: AuthPort;

	constructor(authenticationPort: AuthPort) {
		this.authenticationPort = authenticationPort;
	}

	async login(credentials: LoginCredentialDTO): Promise<LoginResultDTO> {
		const validationResult = loginCredentialSchema.safeParse(credentials);
		if (!validationResult.success) {
			const firstErrorMessage =
				validationResult.error.issues[0]?.message || 'Input kredensial tidak valid.';
			return {
				success: false,
				errorMessage: firstErrorMessage
			};
		}

		return await this.authenticationPort.authenticateWithCredentials(credentials);
	}

	async register(registrationData: RegisterUserDTO): Promise<LoginResultDTO> {
		const validationResult = registerUserSchema.safeParse(registrationData);
		if (!validationResult.success) {
			const firstErrorMessage =
				validationResult.error.issues[0]?.message || 'Input pendaftaran tidak valid.';
			return {
				success: false,
				errorMessage: firstErrorMessage
			};
		}

		return await this.authenticationPort.registerUser(registrationData);
	}

	async validateSession(sessionToken: string): Promise<UserSession | null> {
		if (!sessionToken) {
			return null;
		}
		return await this.authenticationPort.validateSessionToken(sessionToken);
	}

	async logout(sessionToken: string): Promise<void> {
		if (sessionToken) {
			await this.authenticationPort.invalidateSessionToken(sessionToken);
		}
	}

	async getDefaultSeedUser(): Promise<AuthenticatedUser> {
		return await this.authenticationPort.getDefaultSeedUser();
	}

	async getUserProfile(userId: string): Promise<AuthenticatedUser | null> {
		if (!userId) {
			return null;
		}
		return await this.authenticationPort.getUserById(userId);
	}

	async updateProfile(userId: string, profileData: UpdateProfileDTO): Promise<AuthenticatedUser> {
		const validatedData = updateProfileSchema.parse(profileData);
		return await this.authenticationPort.updateUserProfile(userId, validatedData);
	}

	async changePassword(userId: string, passwordData: ChangePasswordDTO): Promise<void> {
		const validatedData = changePasswordSchema.parse(passwordData);
		await this.authenticationPort.changeUserPassword(userId, validatedData);
	}
}
