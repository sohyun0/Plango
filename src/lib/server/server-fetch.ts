import { OPTIONAL_AUTH_GET } from "@/constants/url";
import { notFound } from "next/navigation";
import { isNoAuthURL } from "@/lib/utils";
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
export async function serverFetch<T = unknown>(
  endpoint: string,
  options: ServerFetchOptions = {},
): Promise<T> {
  const baseURL = process.env.NEXT_PUBLIC_API_URL;
  if (!baseURL) throw new ServerFetchError("API URL이 설정되지 않았습니다.", 500);

  const { context = "server-component", ...requestOptions } = options;
  const method = (requestOptions.method ?? "GET").toLowerCase();
  const optionalAuth =
    method === "get" && OPTIONAL_AUTH_GET.some(pattern => pattern.test(endpoint.split("?")[0]));
  const requiresAuth = !optionalAuth && !isNoAuthURL(endpoint, method);

  const request = (accessToken: string | null) => {
    // 재시도 때 새 토큰을 붙일 수 있도록 매 요청에서 헤더를 구성합니다.
    const requestHeaders = new Headers(requestOptions.headers);
    // FormData는 fetch가 boundary를 포함한 Content-Type을 지정합니다.
    if (!(requestOptions.body instanceof FormData) && !requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }
    if (accessToken) {
      requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    }
    return fetch(`${baseURL}${endpoint}`, {
      ...requestOptions,
      cache: "no-store",
      headers: requestHeaders,
    });
  };

  const accessToken = requiresAuth || optionalAuth ? await getAccessToken() : null;
  let response = await request(accessToken);

  if (response.status === 401 && optionalAuth && accessToken) {
    // 공개 글은 만료된 AT가 따라와도 토큰 갱신 없이 비로그인 조회로 이어집니다.
    response = await request(null);
  }

  if (response.status === 401 && requiresAuth) {
    if (context === "route-handler") {
      // 새 AT를 응답 쿠키에 저장하고 원래 요청을 한 번만 다시 보냅니다.
      response = await request(await refreshAccessToken());
    } else if (accessToken || (await getRefreshToken())) {
      // Server Component는 쿠키를 읽을 수만 있습니다.
      // 이 신호를 받은 화면이 스켈레톤을 렌더링하고 브라우저에서 갱신을 시작합니다.
      throw new AccessTokenRefreshRequiredError();
    }
  }

  // 페이지 조회의 404는 Next.js의 not-found 화면으로 연결합니다.
  // Route Handler는 상태 코드를 포함한 오류를 받아 자신의 API 응답을 만듭니다.
  if (response.status === 404 && context === "server-component") notFound();
  if (!response.ok) throw new ServerFetchError("요청 실패", response.status);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
