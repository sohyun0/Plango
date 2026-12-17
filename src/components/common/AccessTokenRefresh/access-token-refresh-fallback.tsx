"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { useAccessTokenRefresh } from "@/providers/access-token-refresh-provider";

/** 보호된 페이지의 SSR 조회에서 401이 확인됐을 때만 렌더링합니다. */
export default function AccessTokenRefreshFallback({ fallback }: { fallback: ReactNode }) {
  const { state, addWaitingScreen, retry, handleRetryUnauthorized } = useAccessTokenRefresh();

  useEffect(() => addWaitingScreen(), [addWaitingScreen]);

  useEffect(() => {
    // 정상적으로 다시 조회되면 컴포넌트가 사라집니다. 남아 있다면 새 SSR에도 401이 난 경우입니다.
    if (state === "refetched") void handleRetryUnauthorized();
  }, [state, handleRetryUnauthorized]);

  if (state === "failed") {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <p role="status">로그인 상태를 복구할 수 없습니다.</p>
        <button type="button" className="underline" onClick={retry}>
          다시 시도
        </button>
      </div>
    );
  }

  return <div aria-busy="true">{fallback}</div>;
}
