import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ commentId: string }> },
) {
  const { commentId } = await params;

  try {
    const body = await req.json();
    const data = await serverFetch(`/comments/${commentId}`, {
      context: "route-handler",
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `PATCH /api/articles/comments/${commentId}`,
      "댓글 수정 중 오류가 발생했습니다.",
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ commentId: string }> },
) {
  const { commentId } = await params;

  try {
    const data = await serverFetch(`/comments/${commentId}`, {
      context: "route-handler",
      method: "DELETE",
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `DELETE /api/articles/comments/${commentId}`,
      "댓글 삭제 중 오류가 발생했습니다.",
    );
  }
}
