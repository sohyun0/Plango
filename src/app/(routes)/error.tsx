"use client";

import RequestError from "@/components/common/RequestError";
import { useRouter } from "next/navigation";
import { startTransition } from "react";

export default function RouteError({ reset }: { reset: () => void }) {
  const router = useRouter();

  return (
    <RequestError
      message="페이지를 불러오지 못했습니다."
      retry={() => {
        startTransition(() => {
          router.refresh();
          reset();
        });
      }}
    />
  );
}
