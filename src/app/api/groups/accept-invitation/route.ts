import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = await serverFetch(`/groups/accept-invitation`, {
      context: "route-handler",
      method: "POST",
      body: JSON.stringify(body),
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `POST /api/groups/accept-invitation`,
      "초대 수락 중 오류가 발생했습니다.",
      { messageStatus: 400 },
    );
  }
}
