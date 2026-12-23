import type { ReactNode } from "react";
import { AccessTokenRefreshRequiredError } from "@/lib/server/error";
import AccessTokenRefreshFallback from "./access-token-refresh-fallback";

/** SSR 조회 중 토큰 갱신 필요 시 페이지의 갱신 대기 화면
 * 헬퍼를 둔 이유는 마이 히스토리, 팀 상세, 할 일 목록에서 같은 예외 처리를 공유하기 위해서
 */

export async function renderWithAccessTokenRefresh(
  render: () => Promise<ReactNode>,
  fallback: ReactNode,
) {
  try {
    // 렌더링을 기다서 서버 조회 오류 잡기
    return await render();
  } catch (error) {
    // 일반 조회 오류와 notFound()는 기존 처리 경계에 전달합니다.
    if (!(error instanceof AccessTokenRefreshRequiredError)) throw error;
    // 브라우저에서 이 컴포넌트가 마운트되면 토큰 갱신이 시작됩니다.
    return <AccessTokenRefreshFallback fallback={fallback} />;
  }
}
