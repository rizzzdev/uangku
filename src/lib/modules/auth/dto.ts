export type { LoginCredentialDTO, RegisterUserDTO } from './validator';

export interface LoginResultDTO {
  success: boolean;
  sessionToken?: string;
  errorMessage?: string;
}
