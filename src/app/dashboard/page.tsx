import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { claimPendingListing, claimedEditUrl } from '@/lib/pending-claim';
import { redirect } from 'next/navigation';
import ConnectPayoutsButton from '@/components/ConnectPayoutsButton';
import DeleteListingButton from '@/components/DeleteListingButton';
import { refreshSellerPayoutStatus } from '@/lib/stripe-connect';
import { avatarUrlFor } from '@/lib/avatar';
import { SELLER_FEE_CAP_DOLLARS, SELLER_KEEPS_PERCENT } from '@/lib/fees';
import { orderStage, publicSaleLabel } from '@/lib/order-rules';
import { sendPayoutEmailOnce } from '@/lib/payout-emails';

export default async function DashboardPage({ searchParams }: { searchParams?: { connect?: string } }) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login?next=/dashboard');
  const claimedId = await claimPendingListing(user);
  if (claimedId) redirect(claimedEditUrl(claimedId));

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  // Always ask Stripe rather than trusting the saved flag: a seller marked ready with an account
  // made in test mode can't be paid live, and needs the "Set up payouts" button again.
  const payoutsReady = !!profile?.stripe_connect_account_id && (await refreshSellerPayoutStatus(user.id));
  const payoutsStarted = !!profile?.stripe_connect_account_id;
  // Back from Stripe's payout form (?connect=complete): confirm it, on screen and by email.
  const justFinishedSetup = searchParams?.connect === 'complete' && payoutsStarted;
  if (justFinishedSetup) await sendPayoutEmailOnce(user.id, payoutsReady ? 'ready' : 'received');
  const { data: listings } = await supabase
    .from('listings')
    .select('*, brands(name)')
    .eq('seller_id', user.id)
    .order('created_at', { ascending: false });

  // Sold saddles read "On Trial" until the sale is final, then "Sold" (same as shoppers see).
  const soldIds = (listings ?? []).filter((l) => l.status === 'sold').map((l) => l.id);
  const { data: sales } = soldIds.length
    ? await supabase
        .from('orders')
        .select('id, listing_id, status, payout_status, shipped_at, delivered_at, release_at, kept_at, confirmed_at, issue_type, review_status, created_at')
        .in('listing_id', soldIds)
        .order('created_at', { ascending: true })
    : { data: [] as any[] };
  const saleByListing = new Map<string, any>();
  for (const o of sales ?? []) saleByListing.set(o.listing_id, o); // latest wins
  const statusText = (l: { id: string; status: string }) => {
    const o = saleByListing.get(l.id);
    return (o && publicSaleLabel(orderStage(o))) ?? l.status.replace('_', ' ');
  };

  // Views in the last 30 days per listing (row-level security limits this to the seller's own).
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const ids = (listings ?? []).map((l) => l.id);
  const { data: views } = ids.length
    ? await supabase.from('listing_views').select('listing_id, visitor_hash').in('listing_id', ids).gte('viewed_at', since).limit(50_000)
    : { data: [] as { listing_id: string; visitor_hash: string }[] };
  const stats = new Map<string, { views: number; visitors: Set<string> }>();
  for (const v of views ?? []) {
    const s = stats.get(v.listing_id) ?? { views: 0, visitors: new Set<string>() };
    s.views += 1;
    s.visitors.add(v.visitor_hash);
    stats.set(v.listing_id, s);
  }

  return (
    <div className="py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-saddle-brown">Your Listings</h1>
        <div className="flex items-center gap-4">
          <Link href="/dashboard/stats" className="text-sm font-semibold underline text-saddle-brown">
            Stats
          </Link>
          <Link href="/dashboard/listings/new" className="bg-saddle-green text-white px-4 py-2 rounded-md font-semibold">
            + New Listing
          </Link>
        </div>
      </div>

      {!avatarUrlFor(user) && (
        <div className="bg-white border border-saddle-line rounded-lg p-4 mb-6 flex items-center justify-between gap-4">
          <p className="text-sm">
            <strong>Add a headshot.</strong> It shows on every saddle you list, so buyers can see who they’re buying from.
          </p>
          <Link href="/account/profile" className="shrink-0 border border-saddle-tan-line text-saddle-brown rounded-md px-3 py-1.5 text-sm font-semibold">Add photo</Link>
        </div>
      )}

      {justFinishedSetup && payoutsReady && (
        <div className="bg-green-50 border border-green-300 rounded-lg p-4 mb-6">
          <p className="font-semibold text-green-900">You’re all set to get paid.</p>
          <p className="text-sm text-green-900 mt-1">
            Stripe approved your payout details, so buyers can now check out on your saddles. When one sells, we send your
            money to your bank after the buyer’s 5-day inspection. We’ve emailed you a confirmation.
          </p>
        </div>
      )}

      {justFinishedSetup && !payoutsReady && (
        <div className="bg-blue-50 border border-blue-300 rounded-lg p-4 mb-6">
          <p className="font-semibold text-blue-900">We got your payout details.</p>
          <p className="text-sm text-blue-900 mt-1">
            Stripe is reviewing them now. That usually takes a few minutes, occasionally a day or two. You don’t need to do
            anything else: we’ll email you as soon as you’re approved.
          </p>
        </div>
      )}

      {!payoutsReady && !justFinishedSetup && (
        <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 mb-6 flex items-center justify-between gap-4">
          <p className="text-sm">
            {payoutsStarted
              ? 'Your payout setup isn’t finished yet. Buyers can’t check out on your saddles until Stripe has the details it needs. If you just finished, Stripe may still be reviewing them; check back shortly.'
              : `Set up payouts to start receiving money from sales (SaddleUp uses Stripe Connect — during our beta you keep ${SELLER_KEEPS_PERCENT}% of every sale, or the sale price minus $${SELLER_FEE_CAP_DOLLARS}, whichever is less).`}
          </p>
          <ConnectPayoutsButton label={payoutsStarted ? 'Finish Payout Setup' : 'Set Up Payouts'} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {listings?.map((l) => (
          <div key={l.id} className="bg-white border border-saddle-tan rounded-lg p-4 flex items-center justify-between">
            <div>
              <p className="font-semibold">
                {l.seat_size}&quot; {l.brands?.name} {l.model}
              </p>
              <p className="text-sm text-gray-500">
                {saleByListing.has(l.id) ? (
                  <Link href={`/sales/${saleByListing.get(l.id).id}`} className="underline">{statusText(l)}</Link>
                ) : (
                  statusText(l)
                )}{' '}
                · ${(l.price_cents / 100).toLocaleString()}
              </p>
              {l.status === 'active' && (
                <p className="text-sm text-saddle-green">
                  {stats.get(l.id)?.views ?? 0} view{stats.get(l.id)?.views === 1 ? '' : 's'} ·{' '}
                  {stats.get(l.id)?.visitors.size ?? 0} visitor{stats.get(l.id)?.visitors.size === 1 ? '' : 's'}{' '}
                  <span className="text-gray-500">(last 30 days)</span>
                </p>
              )}
            </div>
            <div className="flex gap-3 text-sm">
              <Link href={`/saddles/${l.slug}`} className="underline">View</Link>
              <Link href={`/dashboard/listings/${l.id}/stats`} className="underline">Stats</Link>
              <Link href={`/dashboard/listings/${l.id}/edit`} className="underline">Edit</Link>
              {l.status !== 'removed' && l.status !== 'pending_sale' && <DeleteListingButton listingId={l.id} />}
            </div>
          </div>
        ))}
        {listings?.length === 0 && <p className="text-gray-500">You haven&apos;t listed a saddle yet.</p>}
      </div>
    </div>
  );
}
