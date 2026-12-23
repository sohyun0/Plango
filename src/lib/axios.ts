import axios, { AxiosInstance } from "axios";
import { PROTECTED_BFF_CLIENT_TIMEOUT_MS } from "@/constants/auth-timeouts";
import { isNoAuthURL, isOptionalAuthGet } from "@/constants/url";

const DEFAULT_TIMEOUT_MS = 5_000;

/**
 * BFF로 요청을 전달하는 axios 인스턴스
 * 클라이언트 환경에서는 /api로 호출하고, 서버 환경에서는 백엔드 URL을 사용합니다.
 */
const isBrowser = typeof window !== "undefined";

const axiosInstance: AxiosInstance = axios.create({
  baseURL: isBrowser ? "/api" : process.env.NEXT_PUBLIC_API_URL,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

axiosInstance.interceptors.request.use(config => {
  const url = config.url ?? "";
  const pathname = url.split("?")[0];

  // 갱신과 원래 요청의 재시도까지 기다려야 하는 브라우저 보호 요청에만 적용합니다.
  if (
    config.baseURL === "/api" &&
    url.startsWith("/") &&
    !url.startsWith("//") &&
    config.timeout === DEFAULT_TIMEOUT_MS &&
    pathname !== "/auth/logout" &&
    pathname !== "/auth/refresh" &&
    !isNoAuthURL(url, config.method) &&
    !isOptionalAuthGet(url, config.method)
  ) {
    config.timeout = PROTECTED_BFF_CLIENT_TIMEOUT_MS;
  }
  return config;
});

export default axiosInstance;
