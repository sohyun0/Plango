import type { AuthTokenPayload } from "@/types/auth";
import { NextResponse } from "next/server";
import {
  clearTokenCookies,
  getRefreshToken,
  setAccessTokenCookie,
  setTokenCookies,
} from "./cookie";
import { ServerFetchError } from "./error";

const BACKEND_REFRESH_TIMEOUT_MS = 5_000;

/** 로그인 응답의 토큰을 HttpOnly 쿠키에 저장하고 사용자 정보를 반환합니다. */
export const createAuthResponse = async (data: AuthTokenPayload) => {
  await setTokenCookies(data.accessToken, data.refreshToken);
  return NextResponse.json({ user: data.user }, { status: 200 });
};

/** 갱신 요청의 401(토큰이 없거나)·403(백엔드에서 거절된 경우)은 다시 로그인이 필요한 경우입니다. */
export function isRefreshTokenRejected(error: unknown): boolean {
  return error instanceof ServerFetchError && (error.status === 401 || error.status === 403);
}

/**
 * 갱신 토큰으로 새 접근 토큰을 받아 응답의 HttpOnly 쿠키에 저장합니다.
 * Route Handler의 자동 갱신과 /api/auth/refresh에서 함께 사용합니다.
 * 갱신 토큰이 거절되면 쿠키를 지우고, 일시적인 연결 오류에는 기존 쿠키를 유지합니다.
 * 반환하는 토큰은 서버가 원래 백엔드 요청을 재시도할 때 사용합니다.
 */
export async function refreshAccessToken(requestSignal?: AbortSignal): Promise<string> {
  const refreshToken = await getRefreshToken();

  if (!refreshToken) {
    await clearTokenCookies();
    throw new ServerFetchError("로그인이 필요합니다.", 401);
  }

  const baseURL = process.env.NEXT_PUBLIC_API_URL;
  if (!baseURL) throw new ServerFetchError("API URL이 설정되지 않았습니다.", 500);

  // 갱신 API는 기존 AT 대신 RT를 받으므로 인증 재시도 없이 백엔드에 직접 요청합니다.
  const refreshDeadline = AbortSignal.timeout(BACKEND_REFRESH_TIMEOUT_MS);
  const response = await fetch(`${baseURL}/auth/refresh-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
    signal: requestSignal ? AbortSignal.any([requestSignal, refreshDeadline]) : refreshDeadline,
  });

  if (!response.ok) {
    const error = new ServerFetchError("토큰 재발급 실패", response.status);
    // 갱신 토큰이 거절된 경우에만 쿠키를 지웁니다. 일시 오류는 재시도할 수 있게 쿠키를 남깁니다.
    if (isRefreshTokenRejected(error)) await clearTokenCookies();
    throw error;
  }

  const data = (await response.json()) as { accessToken?: unknown } | null;
  if (typeof data?.accessToken !== "string" || !data.accessToken) {
    throw new ServerFetchError("유효하지 않은 accessToken 응답", 500);
  }

  // 브라우저의 다음 요청에는 쿠키가 쓰이고, 현재 백엔드 요청을 재시도할 때는 반환값을 씁니다.
  await setAccessTokenCookie(data.accessToken);
  return data.accessToken;
}
