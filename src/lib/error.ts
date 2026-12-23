import { isAxiosError } from "axios";
import type { ServerErrorHandler, ServerErrorMsg } from "@/types/api";
import { ChangeProfileSchema, SendEmailSchema, SignInSchema, SignUpSchema } from "./schema";

export const devConsoleError = (error: unknown) => {
  if (process.env.NODE_ENV === "development") {
    console.error(error);
  }
};

/**
 * 회원 가입 시 서버에서 전달된 에러 내용을 RHF의 setError에 연결해주는 함수
 * @author sohyun
 */
export const signUpErrorHandler: ServerErrorHandler<SignUpSchema> = (error, setError) => {
  const details = isAxiosError<ServerErrorMsg>(error) ? error.response?.data?.details : undefined;
  const fields = ["email", "nickname", "password", "passwordConfirmation"] as const;
  let hasFieldError = false;

  for (const field of fields) {
    const message = details?.[field]?.message;
    if (typeof message !== "string" || !message.trim()) continue;
    setError(field, { type: "server", message });
    hasFieldError = true;
  }

  if (!hasFieldError) {
    setError("root.server", {
      type: "server",
      message: "회원가입 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
    });
  }
};

/**
 * 로그인 실패시 서버 에러 처리
 * @author sohyun
 */
export const signInErrorHandler: ServerErrorHandler<SignInSchema> = (error, setError) => {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  if (status === 400 || status === 401 || status === 403) {
    setError("email", { type: "server", message: "이메일 혹은 비밀번호를 확인해주세요." });
    setError("password", { type: "server", message: "이메일 혹은 비밀번호를 확인해주세요." });
    return;
  }
  setError("root.server", {
    type: "server",
    message: "로그인 요청을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  });
};

/**
 * 닉네임 중복시 서버 에러 처리
 * @author sohyun
 */
export const nicknameErrorHandler: ServerErrorHandler<ChangeProfileSchema> = (error, setError) => {
  const response = isAxiosError<ServerErrorMsg>(error) ? error.response : undefined;
  const { details, message } = response?.data ?? {};
  const nicknameMessage =
    details?.nickname?.message ??
    (response?.status === 400 && typeof message === "string" && /닉네임|nickname/i.test(message)
      ? message
      : undefined);

  if (nicknameMessage || response?.status === 409) {
    setError("nickname", {
      type: "server",
      message: nicknameMessage || "이미 사용중인 닉네임입니다.",
    });
    return;
  }
  setError("root.server", {
    type: "server",
    message: "프로필 변경에 실패했습니다. 잠시 후 다시 시도해 주세요.",
  });
};

/**
 * 비밀번호 재설정 에러
 * @author sohyun
 */
export const sendEmailErrorHandler: ServerErrorHandler<SendEmailSchema> = (error, setError) => {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  if (status === 400 || status === 404) {
    setError("sendEmail", { type: "server", message: "가입되지 않은 회원정보 입니다." });
    return;
  }
  setError("root.server", {
    type: "server",
    message: "재설정 메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.",
  });
};
