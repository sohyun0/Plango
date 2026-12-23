import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;

  try {
    const data = await serverFetch(`/tasks/${taskId}/comments`, { context: "route-handler" });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `GET /api/tasks/${taskId}/comments`,
      "태스크 댓글을 가져오는 중 오류가 발생했습니다.",
    );
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;

  try {
    const body = await req.json();
    const data = await serverFetch(`/tasks/${taskId}/comments`, {
      context: "route-handler",
      method: "POST",
      body: JSON.stringify(body),
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `POST /api/tasks/${taskId}/comments`,
      "태스크 댓글 작성 중 오류가 발생했습니다.",
    );
  }
}
