import type { ReactNode } from "react";
import { AccessTokenRefreshRequiredError } from "@/lib/server/error";
import AccessTokenRefreshFallback from "./access-token-refresh-fallback";

/**
 * 보호된 페이지의 서버 조회를 실행합니다.
 * 접근 토큰 갱신이 필요하면 브라우저에서 갱신을 시작하는 UI에 페이지 스켈레톤을 전달합니다.
 * 일반 조회 오류와 Next.js의 404는 기존 화면 경계로 전달합니다.
 */
export async function renderWithAccessTokenRefresh(
  render: () => Promise<ReactNode>,
  fallback: ReactNode,
) {
  try {
    return await render();
  } catch (error) {
    if (!(error instanceof AccessTokenRefreshRequiredError)) throw error;
    return <AccessTokenRefreshFallback fallback={fallback} />;
  }
}
