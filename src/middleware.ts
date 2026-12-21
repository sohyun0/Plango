import { NextRequest, NextResponse } from "next/server";
import { GUEST_ONLY, isProtectedPath } from "./constants/url";

/**
 * 라우팅 보호 미들웨어
 * @author sohyun
 */

export const middleware = (req: NextRequest) => {
  const { pathname } = req.nextUrl;
  // 쿠키의 존재 확인-> 토큰이 유효한지는 백엔드 인증 응답판단
  const hasRefreshToken = Boolean(req.cookies.get("refreshToken")?.value);
  const hasAccessToken = Boolean(req.cookies.get("accessToken")?.value);
  const isGuestPath = GUEST_ONLY.includes(pathname);
  const isProtected = isProtectedPath(pathname);

  // 로그인 상태
  if (hasRefreshToken && isGuestPath) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // 게스트 상태, 토큰 만료 -> 404 화면으로 처리
  if (isProtected && !hasRefreshToken && !hasAccessToken) {
    return NextResponse.rewrite(new URL("/not-found", req.url));
  }

  return NextResponse.next();
};
