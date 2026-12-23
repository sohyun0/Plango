import { serverFetch } from "@/lib/server/server-fetch";
import type { User } from "@/types/user";

const getSSRUser = () => serverFetch<User>("/user", { method: "GET" });

export default getSSRUser;
