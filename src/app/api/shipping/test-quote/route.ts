// TEMPORARY (preview only, removed before merging): GET /api/shipping/test-quote
// Prices a typical saddle box from Southern Pines, NC to three US ZIPs with the active shipping
// service, without saving anything.
import { NextResponse } from 'next/server';
import { parcelFor, quoteByZip, shippingProvider } from '@/lib/shipping';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (process.env.VERCEL_ENV === 'production') return NextResponse.json({ error: 'Not available.' }, { status: 404 });
  const u = new URL(req.url);
  const from = u.searchParams.get('from') ?? '28387';
  const insured = Number(u.searchParams.get('insured') ?? 300000);
  const parcel = parcelFor({
    pkg_length_in: Number(u.searchParams.get('l')) || null,
    pkg_width_in: Number(u.searchParams.get('w')) || null,
    pkg_height_in: Number(u.searchParams.get('h')) || null,
    pkg_weight_lb: Number(u.searchParams.get('lb')) || null
  });
  const out: Record<string, unknown> = { provider: shippingProvider(), from, parcel, insured_cents: insured };
  for (const to of ['22101', '60601', '90012']) {
    try {
      out[to] = await quoteByZip(from, to, parcel, insured);
    } catch (e: any) {
      out[to] = { error: String(e?.message ?? e) };
    }
  }
  return NextResponse.json(out);
}
