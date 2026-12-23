import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string; taskListId: string; taskId: string }> },
) {
  const { groupId, taskListId, taskId } = await params;

  try {
    const body = await req.json();
    const data = await serverFetch(
      `/groups/${groupId}/task-lists/${taskListId}/tasks/${taskId}/order`,
      {
        context: "route-handler",
        method: "PATCH",
        body: JSON.stringify(body),
      },
    );
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `PATCH /api/groups/${groupId}/task-lists/${taskListId}/tasks/${taskId}/order`,
      "태스크 순서 변경 중 오류가 발생했습니다.",
    );
  }
}
