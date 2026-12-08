import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { releasePayout } from '@/lib/payouts';
import { recordMissingRewards } from '@/lib/rewards';
import { syncOpenShipments } from '@/lib/shipment-sync';
import { sendDailyReminders } from '@/lib/reminders';
import { refreshStalePriceRanges } from '@/lib/listing-price-range';
import { sendMissedWelcomes } from '@/lib/welcome';
import { refreshSellerPayoutStatus } from '@/lib/stripe-connect';

// Daily: pay sellers whose buyer confirmed receipt or whose inspection window (which starts at
// confirmed delivery) has ended, and free saddles left reserved by abandoned checkouts.
export const maxDuration = 60;

export async function GET(req: Request) {
  const auth = req.headers.get('authorization');
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();

  // Backup for missed checkout.session.expired webhooks.
  const { data: releasedReservations } = await admin.rpc('release_reservation', { p_grace: '1 hour' });

  const { data: dueOrders, error } = await admin
    .from('orders')
    .select('id')
    .eq('status', 'paid')
    .eq('payout_status', 'held')
    .or(`confirmed_at.not.is.null,release_at.lte.${new Date().toISOString()}`);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let released = 0;
  const failed: string[] = [];
  for (const order of dueOrders ?? []) {
    const result = await releasePayout(order.id, { byBuyer: false });
    if (result.ok) released++;
    else if (result.reason !== 'not_eligible') failed.push(order.id);
  }

  // Backup for missed tracking webhooks (runs before payouts on the next day's job too).
  const shipmentsChecked = await syncOpenShipments().catch((e) => {
    console.error('Tracking catch-up failed', e);
    return 0;
  });

  const remindersSent = await sendDailyReminders().catch((e) => {
    console.error('Daily reminders failed', e);
    return 0;
  });

  const rewardsRecorded = await recordMissingRewards().catch((e) => {
    console.error('Importer reward catch-up failed', e);
    return 0;
  });

  // Fair price ranges the save-time check missed (new listings, edits, ranges over 3 weeks old).
  // A couple a day keeps this well inside the time limit; most ranges are set when a listing is saved.
  const priceRangesUpdated = await refreshStalePriceRanges(2).catch((e) => {
    console.error('Price range catch-up failed', e);
    return 0;
  });

  // Welcome emails that didn't go out when the email was confirmed (e.g. a send failed).
  const welcomesSent = await sendMissedWelcomes().catch((e) => {
    console.error('Welcome catch-up failed', e);
    return 0;
  });

  // Sellers still waiting on Stripe's review: check again, which emails them once approved.
  // Backup for a missed account.updated webhook. A small batch keeps this inside the time limit.
  let sellersApproved = 0;
  const { data: pendingSellers } = await admin
    .from('profiles')
    .select('id')
    .not('stripe_connect_account_id', 'is', null)
    .eq('stripe_connect_onboarded', false)
    .limit(20);
  for (const s of pendingSellers ?? []) {
    if (await refreshSellerPayoutStatus(s.id).catch(() => false)) sellersApproved++;
  }

  return NextResponse.json({
    sellersApproved,
    welcomesSent,
    priceRangesUpdated,
    shipmentsChecked,
    remindersSent,
    rewardsRecorded,
    checked: dueOrders?.length ?? 0,
    released,
    failed,
    releasedReservations: releasedReservations ?? 0
  });
}
