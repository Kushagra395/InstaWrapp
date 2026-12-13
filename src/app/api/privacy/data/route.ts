import { NextResponse } from "next/server";
import { z } from "zod";
import { clearSessionCookie, requireAuthSession } from "@/lib/auth";
import {
  deleteImportedAndConnectedData,
  deleteUserAccountAndAllData,
} from "@/lib/privacy";
import { handleApiError } from "@/lib/utils";

const deleteRequestSchema = z.object({
  mode: z
    .enum(["IMPORTED_AND_CONNECTED_DATA", "FULL_ACCOUNT"])
    .default("FULL_ACCOUNT"),
  confirm: z.literal(true),
});

/**
 * Protected data deletion endpoint. Strictly operates on the authenticated
 * session user's ID and never trusts user IDs from the request payload.
 */
export async function DELETE(request: Request) {
  try {
    const session = await requireAuthSession();
    const body: unknown = await request.json();
    const { mode } = deleteRequestSchema.parse(body);

    const summary =
      mode === "FULL_ACCOUNT"
        ? await deleteUserAccountAndAllData(session.user.id)
        : await deleteImportedAndConnectedData(session.user.id);

    const response = NextResponse.json({
      deleted: true,
      mode,
      summary,
      deletedAt: new Date().toISOString(),
    });

    if (mode === "FULL_ACCOUNT") {
      clearSessionCookie(response);
    }

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
