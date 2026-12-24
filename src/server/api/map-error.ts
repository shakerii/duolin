import { TRPCError } from "@trpc/server";
import { DomainError, type DomainErrorCode } from "@/server/modules/errors";

const TRPC_CODE_BY_DOMAIN: Record<DomainErrorCode, TRPCError["code"]> = {
  NOT_FOUND: "NOT_FOUND",
  FORBIDDEN: "FORBIDDEN",
  CONFLICT: "CONFLICT",
  VALIDATION: "BAD_REQUEST",
  PROVIDER_UNAVAILABLE: "SERVICE_UNAVAILABLE",
};

export function mapDomainError(error: unknown): never {
  if (error instanceof DomainError) {
    throw new TRPCError({
      code: TRPC_CODE_BY_DOMAIN[error.code],
      message: error.message,
    });
  }

  throw error;
}

export async function withDomainErrors<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof TRPCError) {
      throw error;
    }
    if (error instanceof DomainError) {
      mapDomainError(error);
    }

    console.error(error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong. Please try again.",
    });
  }
}
