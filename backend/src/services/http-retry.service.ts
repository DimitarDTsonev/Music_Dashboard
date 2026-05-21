import axios, { type AxiosRequestConfig, type AxiosResponse } from "axios";

function retryDelayMs(attempt: number, retryAfter?: string): number {
  const retryAfterSeconds = retryAfter ? Number(retryAfter) : NaN;
  if (Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0) {
    return retryAfterSeconds * 1000;
  }
  return Math.min(4000, 500 * 2 ** attempt);
}

function shouldRetry(status?: number): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

export async function requestWithRetry<T>(
  config: AxiosRequestConfig,
  attempts = 3,
): Promise<AxiosResponse<T>> {
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await axios.request<T>(config);
    } catch (err) {
      lastError = err;
      if (!axios.isAxiosError(err) || !shouldRetry(err.response?.status) || attempt === attempts - 1) {
        throw err;
      }

      const retryAfter = err.response?.headers?.["retry-after"];
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs(attempt, String(retryAfter ?? ""))));
    }
  }

  throw lastError;
}
