/**
 * Structured application error and type-exhaustiveness helpers.
 */

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(message: string, code = "INTERNAL_ERROR", statusCode = 500) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Compile-time exhaustiveness guard for discriminated unions.
 */
export function assertNever(value: never, context = "Unhandled case"): never {
  throw new AppError(`${context}: ${String(value)}`, "UNHANDLED_VARIANT", 500);
}
