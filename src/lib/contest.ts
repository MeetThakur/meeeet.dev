export type Next = { name: string; start: number } | null;

/** The next Codeforces round that has not started, for Krono's countdown. */
export async function getNextContest(): Promise<Next> {
  try {
    const res = await fetch("https://codeforces.com/api/contest.list?gym=false", { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) });
    const data: { result: { name: string; phase: string; startTimeSeconds?: number }[] } = await res.json();
    const next = data.result.filter((c) => c.phase === "BEFORE" && c.startTimeSeconds).sort((a, b) => a.startTimeSeconds! - b.startTimeSeconds!)[0];
    return next ? { name: next.name.replace(/\s*\([^)]*\)/g, "").trim(), start: next.startTimeSeconds! * 1000 } : null;
  } catch {
    return null;
  }
}
