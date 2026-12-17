import { Suspense } from "react";
import { renderWithAccessTokenRefresh } from "@/components/common/AccessTokenRefresh/render-with-access-token-refresh";
import { TaskListPageSkeleton } from "@/components/skeleton-ui/tasklist-skeleton";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import TaskListClient from "./tasklist-client";
import { isEmpty } from "@/lib/utils";
import { notFound } from "next/navigation";
import { getGroupTaskListsforServer } from "@/api/tasklist/index-server";
import { getQueryClient } from "@/lib/getQueryClient";

async function TaskListContent({
  params,
}: {
  params: Promise<{ id: string; taskListId: string }>;
}) {
  return renderWithAccessTokenRefresh(
    async () => {
      const { id, taskListId } = await params;

      if (isEmpty(id) || isEmpty(taskListId)) {
        notFound();
      }

      const groupId = Number(id);
      const queryClient = getQueryClient();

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
    <TaskListPageSkeleton />,
  );
}

export default function TasklistPage({
  params,
}: {
  params: Promise<{ id: string; taskListId: string }>;
}) {
  const fallback = <TaskListPageSkeleton />;
  return (
    <Suspense fallback={fallback}>
      <TaskListContent params={params} />
    </Suspense>
  );
}
