import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ groupId: string; userId: string }> },
) {
  const { groupId, userId } = await params;

  try {
    const data = await serverFetch(`/groups/${groupId}/member/${userId}`, {
      context: "route-handler",
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `GET /api/groups/${groupId}/member/${userId}`,
      "멤버 정보를 가져오는 중 오류가 발생했습니다.",
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ groupId: string; userId: string }> },
) {
  const { groupId, userId } = await params;

  try {
    const data = await serverFetch(`/groups/${groupId}/member/${userId}`, {
      context: "route-handler",
      method: "DELETE",
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `DELETE /api/groups/${groupId}/member/${userId}`,
      "멤버 삭제 중 오류가 발생했습니다.",
    );
  }
}
