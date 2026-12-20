/**
 * Per-process upload admission. The database-backed rate limit remains in place.
 * Two active requests per authenticated account, with a separate process memory cap.
 */
export function createUploadBudget(perAccount = 2, perProcess = 16) {
  if (!Number.isInteger(perAccount) || perAccount < 1
    || !Number.isInteger(perProcess) || perProcess < perAccount) {
    throw new RangeError('Invalid upload budget');
  }
  const active = new Map<string, string>();
  const counts = new Map<string, number>();
  return {
    admit(account: string, request: string): boolean {
      const current = active.get(request);
      if (current !== undefined) return current === account;
      const count = counts.get(account) ?? 0;
      if (count >= perAccount || active.size >= perProcess) return false;
      active.set(request, account);
      counts.set(account, count + 1);
      return true;
    },
    release(request: string): void {
      const account = active.get(request);
      if (account === undefined) return;
      active.delete(request);
      const count = (counts.get(account) ?? 1) - 1;
      if (count) counts.set(account, count);
      else counts.delete(account);
    },
  };
}
