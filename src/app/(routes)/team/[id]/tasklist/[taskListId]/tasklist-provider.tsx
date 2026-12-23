"use client";

import { userMemberPermission } from "@/hooks/taskList/use-tasklist";
import { useAlert } from "@/providers/alert-provider";
import { useUser } from "@/hooks/user/use-userQuery";
import AccessTokenRefreshError from "@/components/common/AccessTokenRefresh/access-token-refresh-error";
import { useAccessTokenRefresh } from "@/providers/access-token-refresh-provider";
import RequestError from "@/components/common/RequestError";
import { taskListPageFallback } from "@/components/skeleton-ui/tasklist-skeleton";
import { Member } from "@/types/tasklist";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

type TaskListProviderType = {
  isTeam: boolean;
  isLoading: boolean;
  memberInfo: Member | null;
  refresh: () => Promise<void>;
  permissionCheck: () => Promise<boolean>;
  currentISOStrDate: string;
  setCurrentISOStrDate: (date: string) => void;
  dateString: string;
};

const TaskListProviderContext = createContext<TaskListProviderType | undefined>(undefined);

export default function TaskListProvider({
  groupId,
  date,
  children,
}: {
  groupId: number;
  date: string;
  children: React.ReactNode;
}) {
  const { user, isPending: isUserLoading, isError, refetch: refetchUser } = useUser();
  // 팀 데이터가 먼저 준비돼도 상위 사용자 조회가 갱신 중일 수 있습니다.
  const { blocked, state } = useAccessTokenRefresh();
  const [memberInfo, setMemberInfo] = useState<Member | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentISOStrDate, setCurrentISOStrDate] = useState(date);

  const { showAlert } = useAlert();

  const dateString = useMemo(() => {
    return currentISOStrDate.split("T")[0];
  }, [currentISOStrDate]);

  const permissionCheck = async () => {
    try {
      await refresh();

      if (isTeam) {
        return true;
      } else {
        await showAlert("팀 권한이 없습니다.");
        return false;
      }
    } catch (error) {
      console.error("권한 체크 중 에러 발생:", error);
      await showAlert("팀 권한 확인 중 오류가 발생했습니다.");
      return false;
    }
  };

  const {
    data,
    refetch,
    isLoading: queryLoading,
    isError: memberError,
  } = userMemberPermission({
    groupId,
    userId: user?.id,
  });

  useEffect(() => {
    if (isUserLoading || isError) return;

    setIsLoading(queryLoading);
    setMemberInfo(data ?? null);
  }, [isUserLoading, isError, queryLoading, data]);

  const refresh = async () => {
    setIsLoading(true);
    const result = await refetch();
    setMemberInfo(result.data ?? null);
    setIsLoading(false);
    if (result.isError) throw result.error;
  };

  if (blocked && state === "failed" && !user) return <AccessTokenRefreshError />;

  // 사용자 정보가 필요한 멤버 화면을 바로 그릴 수 없으므로, 갱신 및 사용자 정보 반영을 기다리는 동안 목록 스켈레톤을 표시합니다.
  // 여기서는 이미 시작한 갱신 상태를 읽습니다. 이 로딩 분기가 새 갱신을 요청하지는 않습니다.
  if (blocked && !user) return taskListPageFallback;
  if (isUserLoading) return taskListPageFallback;
  if (isError && !user)
    return (
      <RequestError message="사용자 정보를 불러오지 못했습니다." retry={() => void refetchUser()} />
    );
  if (!user)
    return (
      <p role="status" className="p-6 text-center">
        할 일 목록을 보려면 로그인해 주세요.
      </p>
    );
  if (memberError && !data)
    return (
      <RequestError message="팀 멤버 정보를 불러오지 못했습니다." retry={() => void refetch()} />
    );

  const isTeam = !!memberInfo;

  return (
    <TaskListProviderContext.Provider
      value={{
        isTeam,
        isLoading,
        memberInfo,
        refresh,
        permissionCheck,
        currentISOStrDate,
        setCurrentISOStrDate,
        dateString,
      }}
    >
      {children}
    </TaskListProviderContext.Provider>
  );
}

export function useTaskListContext() {
  const context = useContext(TaskListProviderContext);
  if (!context) {
    throw new Error("team permission context error");
  }
  return context;
}
