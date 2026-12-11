export function signUpMessage(error: string, extra?: number): string {
  switch (error) {
    case "USERNAME_TAKEN":
      return "An account already uses this email.";
    case "USERNAME_TOO_SHORT":
      return `Email must be at least ${extra ?? 1} character.`;
    case "USERNAME_TOO_LONG":
      return `Email must be at most ${extra ?? 100} characters.`;
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "Email cannot start or end with a space.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "This email contains characters that cannot be used.";
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${extra ?? 8} characters.`;
    case "PASSWORD_TOO_LONG":
      return `Password must be at most ${extra ?? 128} characters.`;
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Password cannot start or end with a space.";
    case "PASSWORD_TOO_COMMON":
      return "Choose a less common password.";
    case "OTHER_ERROR":
      return "The account service is unavailable. Try again.";
    default:
      return "The account could not be created. Try again.";
  }
}

export function signInMessage(error: string, extra?: number): string {
  switch (error) {
    case "USER_NOT_FOUND":
    case "INVALID_CREDENTIALS":
      return "The email or password did not match.";
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${extra ?? 8} characters.`;
    case "PASSWORD_TOO_LONG":
      return "That password is too long.";
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Password cannot start or end with a space.";
    case "RATE_LIMITED":
      return `Too many attempts. Try again in ${Math.ceil((extra ?? 1000) / 1000)} seconds.`;
    case "OTHER_ERROR":
      return "The account service is unavailable. Try again.";
    default:
      return "Sign-in failed. Try again.";
  }
}
