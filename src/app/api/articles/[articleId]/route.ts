import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";
import { ArticleDetail } from "@/types/article";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { articleId } = await params;

  try {
    const data = await serverFetch<ArticleDetail>(`/articles/${articleId}`, {
      context: "route-handler",
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `GET /api/articles/${articleId}`,
      "게시글을 가져오는 중 오류가 발생했습니다.",
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { articleId } = await params;

  try {
    const body = await req.json();
    const payload = {
      ...body,
      content: JSON.stringify(body.content),
    };

    const data = await serverFetch(`/articles/${articleId}`, {
      context: "route-handler",
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `PATCH /api/articles/${articleId}`,
      "게시글 수정 중 오류가 발생했습니다.",
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { articleId } = await params;

  try {
    const data = await serverFetch(`/articles/${articleId}`, {
      context: "route-handler",
      method: "DELETE",
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `DELETE /api/articles/${articleId}`,
      "게시글 삭제 중 오류가 발생했습니다.",
    );
  }
}
