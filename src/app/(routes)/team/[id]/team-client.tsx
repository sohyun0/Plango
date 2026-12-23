"use client";
import { redirect } from "next/navigation";
import { useState, useEffect, type ReactNode } from "react";
import { Container } from "@/components/layout";
import { GetGroupsResponse, TodoListProps } from "@/types/group";
import { Member } from "@/types/tasklist";
import { TeamTitle, TodoList, TeamMember, TeamReport } from "@/components/features/team";
import { useUser } from "@/hooks/user/use-userQuery";
import { useToast } from "@/providers/toast-provider";
import { useQuery } from "@tanstack/react-query";
import AccessTokenRefreshError from "@/components/common/AccessTokenRefresh/access-token-refresh-error";
import { useAccessTokenRefresh } from "@/providers/access-token-refresh-provider";
import RequestError from "@/components/common/RequestError";
import getGroups from "@/api/team/get-groups";

export default function TeamClientPages({
  groupId,
  userRole,
  fallback,
}: {
  groupId: number;
  userRole: string;
  fallback: ReactNode;
}) {
  const { showToast } = useToast();

  const { user, isPending: userLoading, isError: userError, refetch: refetchUser } = useUser();
  const { blocked, state } = useAccessTokenRefresh();

  const [members, setMembers] = useState<Member[]>([]);
  const [todoLists, setTodoLists] = useState<TodoListProps>();

  const { data: groups } = useQuery<GetGroupsResponse, Error>({
    queryKey: ["getGroups", groupId],
    queryFn: () => getGroups(groupId),
  });

  useEffect(() => {
    setTimeout(() => {
      const teamJoinMessage = sessionStorage.getItem("teamJoinMessage");
      if (teamJoinMessage) {
        sessionStorage.removeItem("teamJoinMessage");
        showToast(teamJoinMessage, "success");
      }
    }, 150);
  }, [showToast]);

  useEffect(() => {
    if (groups) {
      setMembers(groups.members);
      setTodoLists({ groupId: groups.id, taskList: groups.taskLists });
    }
  }, [groups]);

  if (blocked && state === "failed" && !user) return <AccessTokenRefreshError />;

  if (userLoading) {
    return fallback;
  }

  if (userError && !user)
    return (
      <RequestError message="사용자 정보를 불러오지 못했습니다." retry={() => void refetchUser()} />
    );

  if (!user) {
    redirect("/");
  }

  const { id: userId } = user;

  return (
    <Container>
      <TeamTitle name={groups?.name || ""} id={groups?.id || 0} userRole={userRole} />
      <TodoList groupId={todoLists?.groupId as number} taskList={todoLists?.taskList || []} />
      <TeamReport taskLists={todoLists?.taskList || []} />
      <TeamMember members={members} userId={userId} userRole={userRole} groupId={groupId} />
    </Container>
  );
}
