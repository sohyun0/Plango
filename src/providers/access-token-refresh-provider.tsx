"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import axiosInstance from "@/lib/axios";
import { isProtectedPath } from "@/constants/url";
import { useQueryClient } from "@tanstack/react-query";

// 백엔드 발급 제한(5초)보다 길게 기다려 Next.js의 실패 응답을 받을 시간을 둡니다.
const REFRESH_RESPONSE_TIMEOUT_MS = 8_000;

type RefreshState = "idle" | "pending" | "refetched" | "failed" | "signing-out";

const AccessTokenRefreshContext = createContext({
  blocked: false, // 브라우저의 useUserQuery()가 /api/user를 자동으로 호출해도 되는지 정하는 값
  state: "idle" as RefreshState,
  addWaitingScreen: () => () => {},
  retry: () => {},
  handleRetryUnauthorized: () => {},
});

export const useAccessTokenRefresh = () => useContext(AccessTokenRefreshContext);

/** 보호된 SSR 조회의 토큰 갱신을 브라우저에서 처리합니다. */
export default function AccessTokenRefreshProvider({
  children,
  refreshRequired,
}: {
  children: ReactNode;
  refreshRequired: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // AuthProvider의 /user 갱신 신호는 보호 경로에서만 처리합니다.
  const refreshRequiredOnProtectedPage = refreshRequired && isProtectedPath(pathname); // 보호 페이지에서 공통 SSR 사용자 조회인 /user가 갱신 필요 신호를 보냈을 때
  const queryClient = useQueryClient();
  const [state, setState] = useState<RefreshState>("idle");
  // AccessTokenRefreshFallback이 마운트되어 있는 화면의 수입니다.
  const [waitingScreens, setWaitingScreens] = useState(0);
  const [isRendering, startTransition] = useTransition(); // 	갱신 API는 성공했고, router.refresh()로 요청한 새 서버 화면을 기다릴 때

  // inFlight는 갱신 API가 끝날 때까지, attempted는 새 SSR 결과를 확인할 때까지 중복 갱신을 막습니다.
  const inFlight = useRef(false);
  const attempted = useRef(false);
  const signingOut = useRef(false);

  const goHomeAfterAuthFailure = useCallback(() => {
    queryClient.clear();
    window.location.replace("/");
  }, [queryClient]);

  const refresh = useCallback(
    async (manual = false) => {
      // 버튼으로 다시 시도하면 이전 시도 기록만 건너뜁니다.
      if (signingOut.current || inFlight.current || (attempted.current && !manual)) return;
      // 첫 호출에서 즉시 잠가 /user와 본문의 갱신 신호가 겹쳐도 한 번만 요청합니다.
      inFlight.current = true;
      attempted.current = true;
      setState("pending"); // 브라우저가 /api/auth/refresh 응답을 기다릴 때

      try {
        const response = await fetch("/api/auth/refresh", {
          method: "POST",
          cache: "no-store",
          signal: AbortSignal.timeout(REFRESH_RESPONSE_TIMEOUT_MS),
        });
        if (response.status === 401 || response.status === 403) {
          // 갱신 API가 쿠키를 정리했으므로 쿼리 캐시를 비우고 홈으로 이동합니다.
          signingOut.current = true;
          goHomeAfterAuthFailure();
          return;
        }
        if (!response.ok) {
          setState("failed");
          return;
        }

        // 새 접근 토큰 쿠키로 현재 페이지를 다시 서버 렌더링합니다.
        startTransition(() => {
          router.refresh();
          setState("refetched");
        });
      } catch {
        setState("failed");
      } finally {
        inFlight.current = false;
      }
    },
    [goHomeAfterAuthFailure, router],
  );

  // 새 접근 토큰으로 다시 읽은 /user나 본문이 또 401이면 로그아웃합니다.
  const handleRetryUnauthorized = useCallback(async () => {
    // 새 서버 화면이 도착한 뒤 한 곳에서만 로그아웃을 시작합니다.
    if (state !== "refetched" || isRendering || signingOut.current) return;
    signingOut.current = true;
    setState("signing-out");

    try {
      await axiosInstance.post("/auth/logout");
    } catch {
      // 쿠키 삭제 요청에 실패해도 현재 보호 페이지에서는 벗어납니다.
    } finally {
      goHomeAfterAuthFailure();
    }
  }, [goHomeAfterAuthFailure, isRendering, state]);

  // 실패한 토큰 갱신을 다시 요청합니다. 새 토큰을 받으면 현재 페이지를 다시 불러옵니다.
  const retry = useCallback(() => refresh(true), [refresh]);

  // 본문의 SSR 조회가 갱신이 필요한 401을 받으면 대기 화면에서 이 함수를 호출합니다.
  const addWaitingScreen = useCallback(() => {
    setWaitingScreens(count => count + 1);
    void refresh();
    return () => setWaitingScreens(count => count - 1);
  }, [refresh]);

  // 보호 경로에선 공통 /user 조회가 보낸 신호도 같은 refresh()로 처리합니다.
  useEffect(() => {
    if (refreshRequiredOnProtectedPage) void refresh();
  }, [refreshRequiredOnProtectedPage, refresh]);

  useEffect(() => {
    // 갱신 후 /user만 다시 401이어도 handleRetryUnauthorized()가 로그아웃을 처리합니다.
    if (refreshRequiredOnProtectedPage) void handleRetryUnauthorized();
  }, [refreshRequiredOnProtectedPage, handleRetryUnauthorized]);

  useEffect(() => {
    // 남은 갱신 신호나 진행 중인 요청이 없으면 다음 401을 처리할 수 있게 초기화합니다.
    if (
      !refreshRequiredOnProtectedPage &&
      !waitingScreens &&
      !isRendering &&
      !inFlight.current &&
      !signingOut.current &&
      state !== "pending"
    ) {
      attempted.current = false;
      if (state !== "idle") setState("idle");
    }
  }, [refreshRequiredOnProtectedPage, waitingScreens, isRendering, state]);

  // 갱신 API와 새 SSR 결과를 기다리는 동안 useUserQuery()의 별도 /api/user 호출을 막습니다.
  const active =
    refreshRequiredOnProtectedPage || waitingScreens > 0 || state === "pending" || isRendering;
  return (
    <AccessTokenRefreshContext.Provider
      value={{
        blocked: active,
        // 서버 렌더링이 끝날 때까지 대기 화면에는 pending을 전달합니다.
        state: isRendering ? "pending" : state,
        addWaitingScreen,
        retry,
        handleRetryUnauthorized,
      }}
    >
      {children}
    </AccessTokenRefreshContext.Provider>
  );
}
