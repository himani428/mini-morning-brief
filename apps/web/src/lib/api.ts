const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, { cache: "no-store", headers: { "Content-Type": "application/json" }, ...init })
    .catch(() => { throw new Error("Cannot reach the server. Try again."); });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Request failed");
  return res.status === 204 ? (undefined as T) : res.json();
}
