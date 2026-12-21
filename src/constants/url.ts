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

// 공개 글 상세는 비로그인으로도 조회할 수 있습니다. AT가 있을 때만 함께 보내 좋아요 상태를 받습니다.
export const OPTIONAL_AUTH_GET = [/^\/articles\/\d+$/];

export const isOptionalAuthGet = (url: string, method = "get") =>
  method.toLowerCase() === "get" &&
  OPTIONAL_AUTH_GET.some(pattern => pattern.test(url.split("?")[0]));

// 게스트만 접근 가능한 페이지
export const GUEST_ONLY = ["/login", "/signup", "/password"];

// 인증이 필요한 보호 라우트
export const PROTECTED_PATHS = ["/my", "/tasks", "/team"];

/**
 * 비로그인 상태에서 접근할 수 없는 페이지인지 확인합니다.
 * 미들웨어와 브라우저 갱신 Provider가 같은 보호 경로를 기준으로 판단합니다.
 * 경로 자체나 하위 경로에만 적용해서 /team은 포함하고 /teamwork 같은 별도 주소는 제외합니다.
 */
export const isProtectedPath = (pathname: string) =>
  PROTECTED_PATHS.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));

/**
 * get 요청중 인증이 불필요한 패턴 필터
 * @author sohyun
 * @param pattern
 * @param url
 */
export const matchPattern = (pattern: string | RegExp, url: string) => {
  if (typeof pattern === "string") {
    return url.startsWith(pattern);
  }
  return pattern.test(url);
};

/**
 * server fetch 에서 사용할 인증이 불필요한 URL 필터
 * @author sohyun
 * @param config
 */

export const isNoAuthURL = (url: string, method = "get") => {
  const apiMethod = method.toLowerCase();
  // 예를 들어 /articles?page=2도 /articles와 같은 공개 GET 규칙을 적용해야 합니다.
  const pathname = url.split("?")[0];

  // method 상관없이 인증 불필요한 URL
  if (NO_AUTH_URLS.some(publicUrl => url.startsWith(publicUrl))) {
    return true;
  }

  // get 요청 중 인증 불필요한 패턴
  if (apiMethod === "get") {
    return NO_AUTH_GET.some(pattern => matchPattern(pattern, pathname));
  }

  return false;
};
