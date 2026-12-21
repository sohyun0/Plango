"use client";

import { useAccessTokenRefresh } from "@/providers/access-token-refresh-provider";

export default function AccessTokenRefreshError() {
  const { retry } = useAccessTokenRefresh();

  return (
    <div className="flex flex-col items-center gap-3 py-10">
      <p role="status">페이지를 불러오지 못했습니다.</p>
      <button type="button" className="underline" onClick={retry}>
        다시 불러오기
      </button>
    </div>
  );
}
