import { AccessTokenRefreshRequiredError } from "@/lib/server/error";
import { unstable_rethrow } from "next/navigation";
import { serverFetch } from "@/lib/server/server-fetch";
import { User } from "@/types/user";

const getSSRUser = async (): Promise<User | null> => {
  try {
    return await serverFetch<User>("/user", {
      method: "GET",
    });
  } catch (error) {
    if (error instanceof AccessTokenRefreshRequiredError) throw error;
    unstable_rethrow(error);
    return null;
  }
};

export default getSSRUser;
