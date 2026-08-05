import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function jsonError(
  code: string,
  message: string,
  status: number,
  details?: unknown,
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status },
  );
}

export function jsonValidationError(error: ZodError) {
  return jsonError("validation_error", "Invalid request body", 400, error.flatten());
}

export function jsonNoContent() {
  return new NextResponse(null, { status: 204 });
}
