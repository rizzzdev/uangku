export type {
	LoginCredentialDTO,
	RegisterUserDTO,
	UpdateProfileDTO,
	ChangePasswordDTO
} from './validator';

export interface LoginResultDTO {
	success: boolean;
	sessionToken?: string;
	errorMessage?: string;
}
