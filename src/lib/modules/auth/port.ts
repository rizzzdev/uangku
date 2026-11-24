import type { AuthenticatedUser, UserSession } from './types';
import type {
	ChangePasswordDTO,
	LoginCredentialDTO,
	LoginResultDTO,
	RegisterUserDTO,
	UpdateProfileDTO
} from './dto';

export interface AuthPort {
	authenticateWithCredentials(credentials: LoginCredentialDTO): Promise<LoginResultDTO>;
	registerUser(dto: RegisterUserDTO): Promise<LoginResultDTO>;
	validateSessionToken(sessionToken: string): Promise<UserSession | null>;
	invalidateSessionToken(sessionToken: string): Promise<void>;
	getDefaultSeedUser(): Promise<AuthenticatedUser>;
	getUserById(userId: string): Promise<AuthenticatedUser | null>;
	updateUserProfile(userId: string, dto: UpdateProfileDTO): Promise<AuthenticatedUser>;
	changeUserPassword(userId: string, dto: ChangePasswordDTO): Promise<void>;
}
