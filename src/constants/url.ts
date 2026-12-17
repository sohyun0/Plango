// 인증이 필요없는 api url
export const NO_AUTH_URLS = [
  "/public",
  "/user/send-reset-password-email",
  "/user/reset-password",
  "/oauthApps",
  "/auth/signUp",
  "/auth/signIn",
  "/auth/refresh-token",
  "/auth/signIn/KAKAO",
];
// 인증이 필요없는 get url
export const NO_AUTH_GET: (string | RegExp)[] = [/^\/articles$/, /^\/articles\/\d+\/comments$/];

// 게시글 상세는 공개 조회입니다. 로그인 사용자의 좋아요 상태를 가져올 때만 AT를 사용합니다.
export const OPTIONAL_AUTH_GET = [/^\/articles\/\d+$/];

// 게스트만 접근 가능한 페이지
export const GUEST_ONLY = ["/login", "/signup", "/password"];

// 인증이 필요한 보호 라우트
export const PROTECTED_PATHS = ["/my", "/tasks", "/team"];

/** 비로그인 상태에서 접근할 수 없는 페이지인지 확인합니다. */
export const isProtectedPath = (pathname: string) =>
  PROTECTED_PATHS.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));
