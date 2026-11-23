export interface AuthenticatedUser {
  id: string;
  username: string;
  fullName: string | null;
  theme: string;
  privacyMode: boolean;
}

export interface UserSession {
  sessionId: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  user: AuthenticatedUser;
}
