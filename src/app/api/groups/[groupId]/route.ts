import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;

  try {
    const data = await serverFetch(`/groups/${groupId}`, { context: "route-handler" });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `GET /api/groups/${groupId}`,
      "그룹 태스크 목록을 가져오는 중 오류가 발생했습니다.",
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  const { groupId } = await params;

  try {
    const body = await req.json();
    const data = await serverFetch(`/groups/${groupId}`, {
      context: "route-handler",
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `PATCH /api/groups/${groupId}`,
      "그룹 정보 수정 중 오류가 발생했습니다.",
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  const { groupId } = await params;

  try {
    const data = await serverFetch(`/groups/${groupId}`, {
      context: "route-handler",
      method: "DELETE",
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `DELETE /api/groups/${groupId}`,
      "그룹 삭제 중 오류가 발생했습니다.",
    );
  }
}
