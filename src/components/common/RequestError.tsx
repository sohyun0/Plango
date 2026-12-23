"use client";

export default function RequestError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <p role="alert">{message}</p>
      <button type="button" className="underline" onClick={retry}>
        다시 불러오기
      </button>
    </div>
  );
}
