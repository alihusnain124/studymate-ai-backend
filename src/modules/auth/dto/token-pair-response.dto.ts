import { UserRole } from "../../users/entities/user.entity";

export class AuthUserSummaryDto {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isEmailVerified: boolean;
}

/** Returned by POST /auth/login — password was correct, an OTP was emailed. */
export class LoginChallengeResponseDto {
  message: string;
  email: string;
}

/** Returned by POST /auth/verify-login-otp and POST /auth/refresh — session
 * established via httpOnly cookies; tokens are never echoed in the body. */
export class SessionResponseDto {
  user: AuthUserSummaryDto;
}
