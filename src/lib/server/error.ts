import { NextResponse } from "next/server";

/**
 * 서버에서 에러 발생시 메세지 출력
 * @author sohyun
 * @param devMessage 터미널에 출력될 메세지
 * @param userMessage 사용자에게 보여줄 메시지(필요하다면)
 * @param status HTTP status code
 */
export function createErrorResponse(devMessage: string, userMessage: string, status = 400) {
  if (process.env.NODE_ENV === "development") {
    console.error(devMessage);
    console.log(`userMessage: ${userMessage} status: ${status}`);
  }

  return NextResponse.json({ message: userMessage }, { status });
}

/**
 * server fetch 헬퍼함수 에러처리
 * @author sohyun
 */
export class ServerFetchError extends Error {
  status: number;
  response?: Response;
  constructor(message: string, status: number, options?: ErrorOptions) {
    super(message, options);
    this.name = "ServerFetchError";
    this.status = status;
  }
}

/**
 * 보호된 SSR 조회가 401을 받으면 렌더링 헬퍼와 AuthProvider에 전달하는 신호입니다.
 * 같은 401이어도 일반 API 실패와 구분해야, 이 경우에만 화면이 브라우저 갱신을 시작할 수 있습니다.
 */
export class AccessTokenRefreshRequiredError extends ServerFetchError {
  constructor() {
    // 기존 서버 오류 처리에서도 HTTP 상태를 확인할 수 있게 ServerFetchError를 상속합니다.
    super("세션 갱신이 필요합니다.", 401);
    this.name = "AccessTokenRefreshRequiredError";
  }
}

type RouteErrorOptions = {
  fields?: string[];
  messageStatus?: number;
};

/** 호출부의 안내를 기본으로 사용하고, 약속된 필드나 업무 오류만 추가로 전달합니다. */
export async function createRouteErrorResponse(
  error: unknown,
  operation: string,
  fallbackMessage: string,
  options: RouteErrorOptions = {},
) {
  const status = error instanceof ServerFetchError ? error.status : 500;
  const statusIsClientError = status >= 400 && status < 500;
  if (
    error instanceof ServerFetchError &&
    statusIsClientError &&
    error.response &&
    (options.fields?.length || options.messageStatus === status)
  ) {
    const body = (await error.response.json().catch(() => null)) as {
      message?: unknown;
      details?: Record<string, { message?: unknown }>;
    } | null;
    const details = Object.fromEntries(
      (options.fields ?? []).flatMap(field => {
        const message = body?.details?.[field]?.message;
        return typeof message === "string" && message.trim() ? [[field, { message }]] : [];
      }),
    );
    const message =
      options.messageStatus === status && typeof body?.message === "string" && body.message.trim()
        ? body.message
        : fallbackMessage;
    return NextResponse.json({ message, details }, { status });
  }

  return createErrorResponse(`${operation} 오류: ${String(error)}`, fallbackMessage, status);
}

export function createRouteDataResponse(data: unknown) {
  return data === undefined ? new NextResponse(null, { status: 204 }) : NextResponse.json(data);
}
