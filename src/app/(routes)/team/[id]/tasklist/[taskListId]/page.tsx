import { Suspense } from "react";
import { renderWithAccessTokenRefresh } from "@/components/common/AccessTokenRefresh/render-with-access-token-refresh";
import { taskListPageFallback } from "@/components/skeleton-ui/tasklist-skeleton";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import TaskListClient from "./tasklist-client";
import { isEmpty } from "@/lib/utils";
import { notFound } from "next/navigation";
import { getGroupTaskListsforServer } from "@/api/tasklist/index-server";
import { getQueryClient } from "@/lib/getQueryClient";

// 주소에서 선택한 팀과 할 일 목록을 확인하는 서버 조회를 바깥 Suspense 안에서 실행합니다.
async function TaskListContent({
  params,
}: {
  params: Promise<{ id: string; taskListId: string }>;
}) {
  return renderWithAccessTokenRefresh(
    async () => {
      const { id, taskListId } = await params;

      // 주소가 잘못됐을 때는 인증 갱신까지 진행할 필요가 없습니다.
      if (isEmpty(id) || isEmpty(taskListId)) {
        notFound();
      }

      const groupId = Number(id);
      const queryClient = getQueryClient();

      // 이 보호된 요청의 401만 갱신 UI로 넘깁니다. 정상 조회 결과로 목록이 실제로 있는지 이어서 확인합니다.
      const groupResult = await getGroupTaskListsforServer(groupId);

      const existTaskList = groupResult.taskLists.some(
        taskList => taskList.id === Number(taskListId),
      );
      if (!existTaskList) notFound();

      return (
        <>
          <HydrationBoundary state={dehydrate(queryClient)}>
            <TaskListClient groupData={groupResult} taskListId={taskListId} />
          </HydrationBoundary>
        </>
      );
    },
    // 토큰을 갱신하는 동안에도 같은 페이지의 탭과 목록 자리 표시를 유지합니다.
    taskListPageFallback,
  );
}

export default function TasklistPage({
  params,
}: {
  params: Promise<{ id: string; taskListId: string }>;
}) {
  // 초기 서버 조회의 일반 로딩 UI를 사용합니다. 이 fallback 자체는 토큰 갱신을 요청하지 않습니다.
  return (
    <Suspense fallback={taskListPageFallback}>
      <TaskListContent params={params} />
    </Suspense>
  );
}
