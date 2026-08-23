import { UserRole } from "../../users/entities/user.entity";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isEmailVerified: boolean;
  isOnboarded: boolean;
  avatarUrl: string | null;
}
