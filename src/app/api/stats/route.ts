import { NextResponse } from "next/server";
import { getStats } from "../../../lib/live";

// Computed at request time; the upstream fetches are cached for an hour and the CDN caches the answer.
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getStats(), {
    headers: { "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
