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
import { isProtectedPath } from "@/constants/url";
import { useQueryClient } from "@tanstack/react-query";

type RefreshState = "idle" | "pending" | "refetched" | "failed" | "signing-out";

const AccessTokenRefreshContext = createContext({
  blocked: false,
  state: "idle" as RefreshState,
  addWaitingScreen: () => () => {},
  retry: () => {},
  handleRetryUnauthorized: () => {},
});

export const useAccessTokenRefresh = () => useContext(AccessTokenRefreshContext);

/**
 * Server Component가 보호된 조회의 401을 확인하면, 브라우저에서 새 AT를 받습니다.
 *
 * 1. 상위 사용자 정보와 화면 본문이 각각 401을 받을 수 있어 갱신 요청을 공유합니다.
 * 2. 갱신 API가 새 AT를 쿠키에 저장한 후 현재 주소의 서버 컴포넌트를 다시 조회합니다.
 * 3. 새 쿠키로 다시 조회해도 401이면 로그아웃합니다. 일시적인 연결 오류는 수동 재시도만 허용합니다.
 */
export default function AccessTokenRefreshProvider({
  children,
  refreshRequired,
}: {
  children: ReactNode;
  refreshRequired: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // 공개 페이지에서는 공통 헤더의 사용자 조회 실패로 본문을 중단하거나 로그아웃하지 않습니다.
  const refreshRequiredOnProtectedPage = refreshRequired && isProtectedPath(pathname);
  const queryClient = useQueryClient();
  const [state, setState] = useState<RefreshState>("idle");
  const [waitingScreens, setWaitingScreens] = useState(0);
  const [isRendering, startTransition] = useTransition();

  // inFlight는 네트워크 요청 중 동시 호출을, attempted는 새 SSR이 끝날 때까지의 재호출을 막습니다.
  const inFlight = useRef(false);
  const attempted = useRef(false);
  const signingOut = useRef(false);

  const goHomeAfterLogout = useCallback(() => {
    queryClient.clear();
    // 다른 주소로 이동하는 경우는 인증이 최종 실패했을 때뿐입니다.
    window.location.replace("/");
  }, [queryClient]);

  const refresh = useCallback(
    async (manual = false) => {
      if (signingOut.current || inFlight.current || (attempted.current && !manual)) return;
      inFlight.current = true;
      attempted.current = true;
      setState("pending");

      try {
        const response = await fetch("/api/auth/refresh", { method: "POST", cache: "no-store" });
        if (response.status === 401 || response.status === 403) {
          // RT가 거절되면 갱신 API 응답에서 쿠키가 이미 제거됩니다.
          signingOut.current = true;
          goHomeAfterLogout();
          return;
        }
        if (!response.ok) {
          setState("failed");
          return;
        }

        // Set-Cookie가 반영되면 현재 주소를 유지한 채 서버 컴포넌트의 결과만 다시 받습니다.
        // 상태 변경을 같은 전환에 넣어 새 SSR 결과가 도착하기 전까지 스켈레톤을 유지합니다.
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
    [goHomeAfterLogout, router],
  );

  const handleRetryUnauthorized = useCallback(async () => {
    if (state !== "refetched" || isRendering || signingOut.current) return;
    signingOut.current = true;
    setState("signing-out");

    // 갱신 응답은 성공했으므로 쿠키가 남아 있습니다. 로그아웃 API로 먼저 삭제합니다.
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
      if (!response.ok) {
        setState("failed");
        return;
      }
      goHomeAfterLogout();
    } catch {
      setState("failed");
    }
  }, [goHomeAfterLogout, isRendering, state]);

  const retry = useCallback(async () => {
    if (!signingOut.current) {
      await refresh(true);
      return;
    }
    // 최종 401 이후에 네트워크가 끊겼다면 토큰을 다시 발급하지 않고 쿠키 삭제만 재시도합니다.
    signingOut.current = false;
    setState("refetched");
  }, [refresh]);

  // 화면의 대기 UI가 살아 있는 동안에는 헤더의 사용자 조회도 갱신 결과를 기다립니다.
  const addWaitingScreen = useCallback(() => {
    setWaitingScreens(count => count + 1);
    void refresh();
    return () => setWaitingScreens(count => count - 1);
  }, [refresh]);

  useEffect(() => {
    if (refreshRequiredOnProtectedPage) void refresh();
  }, [refreshRequiredOnProtectedPage, refresh]);

  useEffect(() => {
    // 새 SSR 결과에서도 상위 사용자 조회가 401이면, 본문에 복구 UI가 없어도 로그아웃합니다.
    if (refreshRequiredOnProtectedPage) void handleRetryUnauthorized();
  }, [refreshRequiredOnProtectedPage, handleRetryUnauthorized]);

  useEffect(() => {
    // 새 SSR이 정상적으로 표시되면 다음 번 만료를 처리할 수 있도록 시도 기록을 초기화합니다.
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

  const active =
    refreshRequiredOnProtectedPage || waitingScreens > 0 || state === "pending" || isRendering;
  return (
    <AccessTokenRefreshContext.Provider
      value={{
        blocked: active,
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
