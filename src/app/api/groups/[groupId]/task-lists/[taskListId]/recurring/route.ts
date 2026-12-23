import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string; taskListId: string }> },
) {
  const { groupId, taskListId } = await params;

  try {
    const body = await req.json();
    const data = await serverFetch(`/groups/${groupId}/task-lists/${taskListId}/recurring`, {
      context: "route-handler",
      method: "POST",
      body: JSON.stringify(body),
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `POST /api/groups/${groupId}/task-lists/${taskListId}/recurring`,
      "반복 태스크 생성 중 오류가 발생했습니다.",
    );
  }
}
