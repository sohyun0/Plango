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

async function TeamContent({ params }: { params: Promise<{ id: string }> }) {
  return renderWithAccessTokenRefresh(
    async () => {
      const { id } = await params;

      const groupId = Number(id);
      const queryClient = getQueryClient();

      const groupData = await getGroupTaskListsforServer(groupId);
      const userGroup = await getSSRUserGroups();
      const user = await getSSRUser();

      const isMember = userGroup.some(ug => ug.id === groupId);

      if (!groupData || !isMember) {
        notFound();
      }
      const memberList = user?.memberships?.filter(mb => mb.groupId === Number(groupId)) || [
        { role: "ADMIN" },
      ];

      queryClient.setQueryData(["getGroups", groupId], groupData);

      const userRole = memberList[0].role;

      return (
        <HydrationBoundary state={dehydrate(queryClient)}>
          <TeamClientPages groupId={groupId} userRole={userRole} />
        </HydrationBoundary>
      );
    },
    <TeamSkeleton />,
  );
}

export default function TeamPages({ params }: { params: Promise<{ id: string }> }) {
  const fallback = <TeamSkeleton />;
  return (
    <Suspense fallback={fallback}>
      <TeamContent params={params} />
    </Suspense>
  );
}
