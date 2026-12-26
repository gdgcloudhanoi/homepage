export class DeadlineError extends Error {
  override name = "DeadlineError";
}

/** The result of `work`, or a DeadlineError at `deadline`. `work` itself is not stopped. */
export async function before<T>(deadline: number, work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<never>((_, reject) => {
    const left = Math.max(deadline - Date.now(), 0);
    timer = setTimeout(() => reject(new DeadlineError("took too long")), left);
  });
  try {
    return await Promise.race([work, tooLate]);
  } finally {
    clearTimeout(timer);
  }
}
