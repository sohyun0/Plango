import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string; taskListId: string }> },
) {
  const { groupId, taskListId } = await params;

  try {
    const { searchParams } = new URL(req.url);
    const endpoint = searchParams.toString()
      ? `/groups/${groupId}/task-lists/${taskListId}?${searchParams.toString()}`
      : `/groups/${groupId}/task-lists/${taskListId}`;
    const data = await serverFetch(endpoint, { context: "route-handler" });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `GET /api/groups/${groupId}/task-lists/${taskListId}`,
      "태스크 목록을 가져오는 중 오류가 발생했습니다.",
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string; taskListId: string }> },
) {
  const { groupId, taskListId } = await params;

  try {
    const body = await req.json();
    const data = await serverFetch(`/groups/${groupId}/task-lists/${taskListId}`, {
      context: "route-handler",
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `PATCH /api/groups/${groupId}/task-lists/${taskListId}`,
      "태스크 목록 수정 중 오류가 발생했습니다.",
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ groupId: string; taskListId: string }> },
) {
  const { groupId, taskListId } = await params;

  try {
    const data = await serverFetch(`/groups/${groupId}/task-lists/${taskListId}`, {
      context: "route-handler",
      method: "DELETE",
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `DELETE /api/groups/${groupId}/task-lists/${taskListId}`,
      "태스크 목록 삭제 중 오류가 발생했습니다.",
    );
  }
}
