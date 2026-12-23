import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;

  try {
    const data = await serverFetch(`/groups/${groupId}/invitation`, { context: "route-handler" });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `GET /api/groups/${groupId}/invitation`,
      "초대 토큰을 가져오는 중 오류가 발생했습니다.",
    );
  }
}
