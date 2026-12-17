import { NextRequest, NextResponse } from "next/server";
import { GUEST_ONLY, isProtectedPath } from "./constants/url";

/**
 * 라우팅 보호 미들웨어
 * @author sohyun
 */

export const middleware = (req: NextRequest) => {
  const { pathname } = req.nextUrl;
  const hasRefreshToken = Boolean(req.cookies.get("refreshToken")?.value);
  const hasAccessToken = Boolean(req.cookies.get("accessToken")?.value);
  const isGuestPath = GUEST_ONLY.includes(pathname);
  const isProtected = isProtectedPath(pathname);

  // 로그인 상태
  if (hasRefreshToken && isGuestPath) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // 남아 있는 접근 토큰이 거절되면 SSR 복구 흐름에서 만료된 세션을 정리합니다.
  if (isProtected && !hasRefreshToken && !hasAccessToken) {
    return NextResponse.rewrite(new URL("/not-found", req.url));
  }

  return NextResponse.next();
};
