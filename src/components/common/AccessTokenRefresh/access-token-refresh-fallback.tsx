"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { useAccessTokenRefresh } from "@/providers/access-token-refresh-provider";
import AccessTokenRefreshError from "./access-token-refresh-error";

/** SSR 조회에서 토큰 갱신이 필요할 때 보여주는 컴포넌트 */
export default function AccessTokenRefreshFallback({ fallback }: { fallback: ReactNode }) {
  const { state, addWaitingScreen, handleRetryUnauthorized } = useAccessTokenRefresh();

  // AccessTokenRefreshProvider에 토큰 갱신을 요청
  // 토큰 갱신을 기다리는 화면이 있음을 알림, 완료 또는 페이지를 벗어나면 대기 등록 해제
  useEffect(() => addWaitingScreen(), [addWaitingScreen]);

  useEffect(() => {
    // 새 토큰으로 다시 조회해도 401이면, 자동으로 로그아웃 시도 후 메인으로 이동
    if (state === "refetched") void handleRetryUnauthorized();
  }, [state, handleRetryUnauthorized]);

  // 토큰 갱신에 일시적으로 실패하면 다시 불러오기 노출
  if (state === "failed") return <AccessTokenRefreshError />;

  // 토큰 갱신 중일 때 스켈레톤 노출
  return <div aria-busy="true">{fallback}</div>;
}
