import { renderWithAccessTokenRefresh } from "@/components/common/AccessTokenRefresh/render-with-access-token-refresh";
import { AccessTokenRefreshRequiredError, ServerFetchError } from "@/lib/server/error";
import { Suspense, type ReactNode } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import getSSRHistory from "@/api/user/get-ssr-history";
import HistoryListSkeleton from "@/components/skeleton-ui/history-list-skeleton";
import QueryErrorBoundary from "@/components/common/QueryErrorBoundary";
import HistoryClient from "./history-client";
import { getQueryClient } from "@/lib/getQueryClient";

// 서버 조회를 비동기 자식에 둬야 바깥 Suspense가 조회 중에 서버 조회에서 사용된 스켈레톤을 재사용함
async function HistoryContent({ fallback }: { fallback: ReactNode }) {
  return renderWithAccessTokenRefresh(
    async () => {
      const queryClient = getQueryClient();
      try {
        // 실패처리를 위해 prefetchQuery에서 fetchQuery로 변경
        await queryClient.fetchQuery({
          queryKey: ["history"],
          queryFn: getSSRHistory,
          retry: false,
        });
      } catch (error) {
        // 토큰 갱신, notFound 전달
        if (
          error instanceof AccessTokenRefreshRequiredError ||
          !(error instanceof ServerFetchError)
        ) {
          throw error;
        }
        // 처리할 수 있는 SSR 실패에만 기존 클라이언트 조회와 오류 UI 노출
      }

      return (
        <HydrationBoundary state={dehydrate(queryClient)}>
          <QueryErrorBoundary prefix="내 히스토리를 ">
            <HistoryClient />
          </QueryErrorBoundary>
        </HydrationBoundary>
      );
    },
    // 401 갱신 시 사용되는 스켈레톤
    fallback,
  );
}

export default function MyHistoryPage() {
  // 초기 조회와 초기 조회 실패하여 재시도 시 사용하는 스켈레톤
  const fallback = <HistoryListSkeleton />;
  return (
    <Suspense fallback={fallback}>
      <HistoryContent fallback={fallback} />
    </Suspense>
  );
}
