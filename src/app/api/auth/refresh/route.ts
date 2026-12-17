import { NextResponse } from "next/server";
import { isRefreshTokenRejected, refreshAccessToken } from "@/lib/server/auth";
import { createErrorResponse } from "@/lib/server/error";

/**
 * SSR 조회에서 401이 확인된 뒤 브라우저가 백그라운드에서 호출합니다.
 * 새 접근 토큰은 응답 쿠키로 설정하고, 본문에는 갱신 성공 여부만 반환합니다.
 */
export async function POST() {
  try {
    await refreshAccessToken();
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const expired = isRefreshTokenRejected(error);
    return createErrorResponse(
      `refresh 오류: ${error}`,
      expired ? "로그인 세션이 만료되었습니다." : "일시적인 오류입니다. 다시 시도해 주세요.",
      expired ? 401 : 503,
    );
  }
}
