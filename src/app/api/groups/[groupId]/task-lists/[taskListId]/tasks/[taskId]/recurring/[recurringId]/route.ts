import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function DELETE(
  _req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ groupId: string; taskListId: string; taskId: string; recurringId: string }>;
  },
) {
  const { groupId, taskListId, taskId, recurringId } = await params;

  try {
    const data = await serverFetch(
      `/groups/${groupId}/task-lists/${taskListId}/tasks/${taskId}/recurring/${recurringId}`,
      {
        context: "route-handler",
        method: "DELETE",
      },
    );
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `DELETE /api/groups/${groupId}/task-lists/${taskListId}/tasks/${taskId}/recurring/${recurringId}`,
      "반복 태스크 삭제 중 오류가 발생했습니다.",
    );
  }
}
