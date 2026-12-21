import { AccessTokenRefreshRequiredError } from "@/lib/server/error";
import AccessTokenRefreshProvider from "./access-token-refresh-provider";
import type { ReactNode } from "react";
import { getRefreshToken } from "@/lib/server/cookie";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import getSSRUser from "@/api/user/get-ssr-user";
import { getQueryClient } from "@/lib/getQueryClient";
import { authQueryKeys } from "@/queryKeys/Auth";

export type AuthProviderProps = {
  children: ReactNode;
};

export default async function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = getQueryClient();
  const refreshToken = await getRefreshToken();

  let refreshRequired = false;

  // 보호 경로와 동일하게 갱신 토큰이 있는 경우만 사용자 정보를 조회합니다.
  if (refreshToken) {
    try {
      // fetchQuery는 getSSRUser()가 던진 갱신 신호를 아래 catch에 전달합니다.
      await queryClient.fetchQuery({
        queryKey: authQueryKeys.user,
        queryFn: getSSRUser,
        retry: false, // 서버에서 같은 사용자 조회를 자동 재시도하지 않습니다.
      });
    } catch (error) {
      if (!(error instanceof AccessTokenRefreshRequiredError)) throw error;

      // 갱신 필요 신호를 Provider에 넘기고, children도 렌더링해 페이지별 로딩 화면을 표시합니다.
      refreshRequired = true;
    }
  } else {
    queryClient.setQueryData(authQueryKeys.user, null);
  }

  return (
    <AccessTokenRefreshProvider refreshRequired={refreshRequired}>
      <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>
    </AccessTokenRefreshProvider>
  );
}
