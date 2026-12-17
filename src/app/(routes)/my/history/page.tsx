import { renderWithAccessTokenRefresh } from "@/components/common/AccessTokenRefresh/render-with-access-token-refresh";
import { AccessTokenRefreshRequiredError } from "@/lib/server/error";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import getSSRHistory from "@/api/user/get-ssr-history";
import HistoryListSkeleton from "@/components/skeleton-ui/history-list-skeleton";
import QueryErrorBoundary from "@/components/common/QueryErrorBoundary";
import HistoryClient from "./history-client";
import { getQueryClient } from "@/lib/getQueryClient";

async function HistoryContent() {
  return renderWithAccessTokenRefresh(
    async () => {
      const queryClient = getQueryClient();
      try {
        await queryClient.fetchQuery({
          queryKey: ["history"],
          queryFn: getSSRHistory,
          retry: false,
        });
      } catch (error) {
        if (error instanceof AccessTokenRefreshRequiredError) throw error;
        unstable_rethrow(error);
      }

      return (
        <HydrationBoundary state={dehydrate(queryClient)}>
          <QueryErrorBoundary prefix="내 히스토리를 ">
            <Suspense fallback={<HistoryListSkeleton />}>
              <HistoryClient />
            </Suspense>
          </QueryErrorBoundary>
        </HydrationBoundary>
      );
    },
    <HistoryListSkeleton />,
  );
}

export default function MyHistoryPage() {
  const fallback = <HistoryListSkeleton />;
  return (
    <Suspense fallback={fallback}>
      <HistoryContent />
    </Suspense>
  );
}
