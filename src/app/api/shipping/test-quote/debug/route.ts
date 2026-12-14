// TEMPORARY (preview only): price breakdown with and without ParcelGuard. Removed before merge.
import { NextResponse } from 'next/server';
import { parcelFor } from '@/lib/shipping';
import { debugRates } from '@/lib/shipstation';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (process.env.VERCEL_ENV === 'production') return NextResponse.json({ error: 'Not available.' }, { status: 404 });
  const parcel = parcelFor({ pkg_length_in: null, pkg_width_in: null, pkg_height_in: null, pkg_weight_lb: null });
  const out: Record<string, unknown> = {};
  for (const ins of ['parcelguard', 'none']) {
    try {
      out[ins] = await debugRates('28387', '90012', parcel, 300000, ins);
    } catch (e: any) {
      out[ins] = { error: String(e?.message ?? e) };
    }
  }
  return NextResponse.json(out);
}
