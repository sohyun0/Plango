import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";
import { ArticleDetail } from "@/types/article";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { articleId } = await params;

  try {
    const data = await serverFetch<ArticleDetail>(`/articles/${articleId}/like`, {
      context: "route-handler",
      method: "POST",
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `POST /api/articles/${articleId}/like`,
      "좋아요 처리 중 오류가 발생했습니다.",
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { articleId } = await params;

  try {
    const data = await serverFetch<ArticleDetail>(`/articles/${articleId}/like`, {
      context: "route-handler",
      method: "DELETE",
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `DELETE /api/articles/${articleId}/like`,
      "좋아요 취소 중 오류가 발생했습니다.",
    );
  }
}
