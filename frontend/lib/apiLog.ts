// Keeps the last API calls this page made, so the UI can show them live.
export interface ApiCall { id: number; method: string; path: string; status: number; ms: number }

let calls: ApiCall[] = [];
let seq = 0;
const listeners = new Set<(c: ApiCall[]) => void>();

export function logCall(method: string, path: string, status: number, ms: number) {
  calls = [{ id: ++seq, method, path: path.split("?")[0], status, ms }, ...calls].slice(0, 30);
  listeners.forEach((fn) => fn(calls));
}

export function subscribe(fn: (c: ApiCall[]) => void) {
  listeners.add(fn);
  fn(calls);
  return () => { listeners.delete(fn); };
}
