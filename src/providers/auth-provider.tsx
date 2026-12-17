import { unstable_rethrow } from "next/navigation";
import { AccessTokenRefreshRequiredError } from "@/lib/server/error";
import AccessTokenRefreshProvider from "./access-token-refresh-provider";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import getSSRUser from "@/api/user/get-ssr-user";
import { getQueryClient } from "@/lib/getQueryClient";
import { authQueryKeys } from "@/queryKeys/Auth";

export type AuthProviderProps = {
  children: ReactNode;
};

export default async function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = getQueryClient();
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  let refreshRequired = false;

  if (accessToken || cookieStore.get("refreshToken")?.value) {
    try {
      await queryClient.fetchQuery({
        queryKey: authQueryKeys.user,
        queryFn: getSSRUser,
        retry: false,
      });
    } catch (error) {
      // 목록·팀 화면은 각자의 스켈레톤을 렌더링할 수 있도록 children을 유지합니다.
      // 헤더의 사용자 조회도 같은 갱신 요청이 끝날 때까지 기다립니다.
      if (error instanceof AccessTokenRefreshRequiredError) refreshRequired = true;
      else unstable_rethrow(error);
    }
  }

  return (
    <AccessTokenRefreshProvider refreshRequired={refreshRequired}>
      <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>
    </AccessTokenRefreshProvider>
  );
}
