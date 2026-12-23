import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { articleId } = await params;

  try {
    const { searchParams } = new URL(req.url);
    const endpoint = searchParams.toString()
      ? `/articles/${articleId}/comments?${searchParams.toString()}`
      : `/articles/${articleId}/comments`;

    const data = await serverFetch(endpoint, { context: "route-handler" });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `GET /api/articles/${articleId}/comments`,
      "댓글을 가져오는 중 오류가 발생했습니다.",
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { articleId } = await params;

  try {
    const body = await req.json();
    const data = await serverFetch(`/articles/${articleId}/comments`, {
      context: "route-handler",
      method: "POST",
      body: JSON.stringify(body),
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `POST /api/articles/${articleId}/comments`,
      "댓글 작성 중 오류가 발생했습니다.",
    );
  }
}
