// apiErrorMessage 는 API 오류에서 서버가 준 문구를 꺼낸다. 없으면 빈 문자열이다 —
// 호출하는 쪽이 화면 문구로 대신한다.
export function apiErrorMessage(error: unknown): string {
  const e = error as {
    response?: { data?: { error?: { message?: string } } };
    message?: string;
  } | null;
  return e?.response?.data?.error?.message || e?.message || "";
}
