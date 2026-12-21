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
  const isGuestPath = GUEST_ONLY.includes(pathname);
  const isProtected = isProtectedPath(pathname);

  // 로그인 상태
  if (hasRefreshToken && isGuestPath) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // 로그아웃 뒤 접근 토큰만 남은 요청도 비로그인으로 처리합니다.
  if (isProtected && !hasRefreshToken) {
    return NextResponse.rewrite(new URL("/not-found", req.url));
  }

  return NextResponse.next();
};
