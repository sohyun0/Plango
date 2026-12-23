import { NextRequest, NextResponse } from "next/server";
import { serverFetch } from "@/lib/server/server-fetch";
import { createRouteDataResponse, createRouteErrorResponse } from "@/lib/server/error";

export async function GET() {
  try {
    const data = await serverFetch("/user", { context: "route-handler" });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `GET /api/user`,
      "회원 정보를 가져오는 중 오류가 발생했습니다.",
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const data = await serverFetch("/user", {
      context: "route-handler",
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return createRouteDataResponse(data);
  } catch (error) {
    return createRouteErrorResponse(
      error,
      `PATCH /api/user`,
      "회원 정보 수정 중 오류가 발생했습니다.",
      { fields: ["nickname"], messageStatus: 400 },
    );
  }
}

export async function DELETE() {
  try {
    await serverFetch<void>("/user", {
      context: "route-handler",
      method: "DELETE",
    });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return createRouteErrorResponse(error, `DELETE /api/user`, "회원 탈퇴 중 오류가 발생했습니다.");
  }
}
