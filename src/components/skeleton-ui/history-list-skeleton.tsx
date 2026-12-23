"use client";

import { useEffect, useState } from "react";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

export default function HistoryListSkeleton() {
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    // 알림 영역을 먼저 렌더링한 다음 문구를 넣어 스크린 리더가 변경을 감지하게 합니다.
    const frame = requestAnimationFrame(() => setAnnouncement("데이터 불러오는 중"));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="mt-10 flex flex-col gap-4 [&>span]:text-center">
      <span role="status" aria-atomic="true" className="sr-only">
        {announcement}
      </span>
      <Skeleton height={22} width={180} />
      <Skeleton borderRadius={12} height={44} width={"100%"} />
      <Skeleton borderRadius={12} height={44} width={"100%"} />
      <Skeleton borderRadius={12} height={44} width={"100%"} />
      <Skeleton borderRadius={12} height={44} width={"100%"} />
      <Skeleton borderRadius={12} height={44} width={"100%"} />
      <Skeleton borderRadius={12} height={44} width={"100%"} />
    </div>
  );
}
