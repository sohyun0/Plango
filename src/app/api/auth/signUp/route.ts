import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteErrorResponse } from "@/lib/server/error";
import { createAuthResponse } from "@/lib/server/auth";
import { signUpSchema } from "@/lib/schema";
import type { AuthTokenPayload } from "@/types/auth";

const SIGN_UP_ERROR_MESSAGE = "회원가입 중 오류가 발생했습니다.";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = await serverFetch<AuthTokenPayload>("/auth/signUp", {
      context: "route-handler",
      method: "POST",
      body: JSON.stringify(body),
    });
    return await createAuthResponse(data);
  } catch (error) {
    return createRouteErrorResponse(error, "POST /api/auth/signUp", SIGN_UP_ERROR_MESSAGE, {
      fields: Object.keys(signUpSchema.shape),
    });
  }
}
