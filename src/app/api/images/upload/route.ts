import { NextRequest } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const res = await serverFetch("/images/upload", {
      context: "route-handler",
      method: "POST",
      body: formData,
    });
    return createRouteDataResponse(res);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `POST /api/images/upload`,
      "이미지 업로드 중 오류가 발생했습니다.",
    );
  }
}
