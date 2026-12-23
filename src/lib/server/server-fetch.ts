import { PROTECTED_BFF_DEADLINE_MS } from "@/constants/auth-timeouts";
import { isNoAuthURL, isOptionalAuthGet } from "@/constants/url";
import { notFound } from "next/navigation";
import { refreshAccessToken } from "./auth";
import { getAccessToken, getRefreshToken } from "./cookie";
import { ServerFetchError, AccessTokenRefreshRequiredError } from "./error";

type ServerFetchOptions = RequestInit & {
  context?: "server-component" | "route-handler";
};

/**
 * Server Component와 Route Handler가 공통으로 사용하는 백엔드 요청 함수입니다.
 * 기본값은 SSR 조회입니다. 쿠키를 변경할 수 있는 Route Handler만
 * context에 "route-handler"를 지정해 토큰 갱신과 재시도를 허용합니다.
 */
/** 백엔드 API를 호출하고 보호 요청의 401을 호출 위치에 따라 처리합니다. */
export async function serverFetch<T = unknown>(
  endpoint: string,
  options: ServerFetchOptions = {},
): Promise<T> {
  const baseURL = process.env.NEXT_PUBLIC_API_URL;
  if (!baseURL) throw new ServerFetchError("API URL이 설정되지 않았습니다.", 500);

  const { context = "server-component", ...requestOptions } = options;
  const method = (requestOptions.method ?? "GET").toLowerCase();
  const optionalAuth = isOptionalAuthGet(endpoint, method);
  const requiresAuth = !optionalAuth && !isNoAuthURL(endpoint, method);
  const refreshToken = requiresAuth || optionalAuth ? await getRefreshToken() : null;

  // 갱신 토큰이 없는 요청은 남아 있는 접근 토큰으로 보호 API를 호출할 수 없습니다.
  if (requiresAuth && !refreshToken) {
    throw new ServerFetchError("로그인이 필요합니다.", 401);
  }

  let signal = requestOptions.signal ?? undefined;
  if (requiresAuth && context === "route-handler") {
    // 최초 요청과 갱신 후 재시도가 같은 종료 시점을 공유합니다.
    const deadline = AbortSignal.timeout(PROTECTED_BFF_DEADLINE_MS);
    signal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  }

  const request = async (accessToken: string | null) => {
    // 재요청마다 원본 헤더에서 시작해 이전 요청에 붙인 접근 토큰이 남지 않게 합니다.
    const requestHeaders = new Headers(requestOptions.headers);
    // FormData를 보내면 fetch가 본문에 맞는 Content-Type을 정합니다.
    if (!(requestOptions.body instanceof FormData) && !requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }
    if (accessToken) {
      requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    } else if (optionalAuth) {
      requestHeaders.delete("Authorization");
    }
    try {
      return await fetch(`${baseURL}${endpoint}`, {
        ...requestOptions,
        cache: "no-store",
        signal,
        headers: requestHeaders,
      });
    } catch (error) {
      // SSR 연결 실패를 ServerFetchError로 바꿔 페이지가 일반 조회 실패로 처리할 수 있게 합니다.
      if (context === "server-component" && error instanceof TypeError) {
        throw new ServerFetchError("백엔드 요청을 완료하지 못했습니다.", 502, { cause: error });
      }
      throw error;
    }
  };

  const accessToken = refreshToken ? await getAccessToken() : null;
  let response = await request(accessToken);

  // 공개 글은 만료된 AT가 따라와도 토큰 갱신 없이 비로그인 조회로 이어집니다.
  if (response.status === 401 && optionalAuth && accessToken) {
    response = await request(null);
  }

  if (response.status === 401 && requiresAuth) {
    if (context === "route-handler") {
      // 새 AT를 쿠키에 저장한 뒤, 그 토큰으로 원래 백엔드 요청을 한 번 다시 보냅니다.
      response = await request(await refreshAccessToken(signal));
    } else {
      // 갱신 토큰이 있는 SSR 요청의 401은 브라우저 갱신으로 넘깁니다.
      throw new AccessTokenRefreshRequiredError();
    }
  }

  // 페이지 조회의 404는 Next.js의 not-found 화면에 맡깁니다.
  if (response.status === 404 && context === "server-component") notFound();
  if (!response.ok) {
    const error = new ServerFetchError("요청 실패", response.status);
    error.response = response;
    throw error;
  }
  // 204는 본문이 없는 성공 응답입니다.
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
  } catch (error) {
    // SSR 응답을 읽거나 파싱하지 못해도 페이지에서는 일반 조회 실패로 처리합니다.
    if (
      context === "server-component" &&
      (error instanceof TypeError || error instanceof SyntaxError)
    ) {
      throw new ServerFetchError("백엔드 응답을 읽을 수 없습니다.", 502, { cause: error });
    }
    throw error;
  }
}
