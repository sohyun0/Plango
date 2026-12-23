import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function GET() {
  try {
    const data = await serverFetch("/user/history", { context: "route-handler" });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `GET /api/user/history`,
      "히스토리를 가져오는 중 오류가 발생했습니다.",
    );
  }
}
