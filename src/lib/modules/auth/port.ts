import type { AuthenticatedUser, UserSession } from './types';
import type { LoginCredentialDTO, LoginResultDTO, RegisterUserDTO } from './dto';

export interface AuthPort {
  authenticateWithCredentials(credentials: LoginCredentialDTO): Promise<LoginResultDTO>;
  registerUser(dto: RegisterUserDTO): Promise<LoginResultDTO>;
  validateSessionToken(sessionToken: string): Promise<UserSession | null>;
  invalidateSessionToken(sessionToken: string): Promise<void>;
  getDefaultSeedUser(): Promise<AuthenticatedUser>;
}
