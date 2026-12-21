import { Suspense } from "react";
import { renderWithAccessTokenRefresh } from "@/components/common/AccessTokenRefresh/render-with-access-token-refresh";
import TeamSkeleton from "@/components/skeleton-ui/team-skeleton";
import { notFound } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getGroupTaskListsforServer } from "@/api/tasklist/index-server";
import getSSRUserGroups from "@/api/team/get-ssr-user-groups";
import getSSRUser from "@/api/user/get-ssr-user";
import TeamClientPages from "./team-client";
import { getQueryClient } from "@/lib/getQueryClient";

const fallback = <TeamSkeleton />;

// 팀 데이터와 사용자 소속을 서버에서 조회하는 비동기 영역입니다.
async function TeamContent({ params }: { params: Promise<{ id: string }> }) {
  return renderWithAccessTokenRefresh(
    async () => {
      const { id } = await params;

      const groupId = Number(id);
      const queryClient = getQueryClient();

      // 세 요청 중 보호된 조회가 401을 받으면 아래 멤버 검사보다 먼저 갱신 UI로 넘깁니다.
      const groupData = await getGroupTaskListsforServer(groupId);
      const userGroup = await getSSRUserGroups();
      const user = await getSSRUser();

      const isMember = userGroup.some(ug => ug.id === groupId);

      // 팀이 없거나 접근할 수 없는 경우에는 기존 404 흐름을 사용합니다.
      if (!groupData || !isMember) {
        notFound();
      }
      const memberList = user?.memberships?.filter(mb => mb.groupId === Number(groupId)) || [
        { role: "ADMIN" },
      ];

      // 서버의 팀 조회 결과를 클라이언트가 쓰는 쿼리 키에 미리 넣어 hydration으로 넘깁니다.
      queryClient.setQueryData(["getGroups", groupId], groupData);

      const userRole = memberList[0].role;

      return (
        <HydrationBoundary state={dehydrate(queryClient)}>
          <TeamClientPages groupId={groupId} userRole={userRole} fallback={fallback} />
        </HydrationBoundary>
      );
    },
    // 갱신 동안 팀 화면의 원래 스켈레톤을 유지합니다.
    fallback,
  );
}

export default function TeamPages({ params }: { params: Promise<{ id: string }> }) {
  // 초기 서버 조회가 끝나길 기다립니다. 갱신은 TeamContent의 조회가 401을 받은 경우에만 켜집니다.
  return (
    <Suspense fallback={fallback}>
      <TeamContent params={params} />
    </Suspense>
  );
}
