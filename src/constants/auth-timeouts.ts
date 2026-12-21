// 보호 BFF 요청의 최초 백엔드 호출, 토큰 발급, 원래 요청 재시도가 공유하는 시간입니다.
export const PROTECTED_BFF_DEADLINE_MS = 12_000;
// BFF가 실패 응답을 보내고 브라우저가 받을 수 있도록 서버보다 길게 기다립니다.
export const PROTECTED_BFF_CLIENT_TIMEOUT_MS = 15_000;
