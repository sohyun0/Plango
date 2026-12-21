import { AccessTokenRefreshRequiredError, ServerFetchError } from "@/lib/server/error";
import { serverFetch } from "@/lib/server/server-fetch";
import { User } from "@/types/user";

const getSSRUser = async (): Promise<User | null> => {
  try {
    // SSR 기본 문맥으로 사용자 정보를 조회합니다. 만료 시 이 요청에서 쿠키를 쓰지 않습니다.
    return await serverFetch<User>("/user", {
      method: "GET",
    });
  } catch (error) {
    // 처리할 수 있는 조회 실패만 null로 바꿉니다. 토큰 갱신, notFound 등은 상위 경계로 보냅니다.
    if (error instanceof AccessTokenRefreshRequiredError || !(error instanceof ServerFetchError)) {
      throw error;
    }
    return null;
  }
};

export default getSSRUser;
