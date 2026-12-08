// Emails about a seller's payout setup, in Danielle's personal style (same look as the welcome email).
//
//  - "received": the seller finished Stripe's form but Stripe is still reviewing it.
//  - "ready":    Stripe approved the account; the seller can now be paid.
//
// Each goes out at most once per Stripe payout account (notification_log.dedupe_key), so a seller
// who has to redo setup (e.g. a new account) hears again, but reloading a page never resends.
// Never throws: an email problem must never block payouts or checkout.
import { createAdminClient } from '@/lib/supabase/server';
import { sendEmail } from '@/lib/messaging';
import { emailLogo, emailSignature, TEXT_SIGNATURE, WELCOME_FROM } from '@/lib/welcome';
import { SELLER_FEE_CAP_DOLLARS, SELLER_KEEPS_PERCENT } from '@/lib/fees';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://saddleup.me').replace(/\/$/, '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export type PayoutEmailKind = 'received' | 'ready';

export function payoutEmail(kind: PayoutEmailKind, fullName: string | null) {
  const first = fullName?.trim().split(/\s+/)[0];
  const hi = first ? `Hi ${first},` : 'Hi there,';

  const content =
    kind === 'ready'
      ? {
          subject: 'You’re all set to get paid on SaddleUp',
          paras: [
            'Good news: Stripe has approved your payout details, so you’re all set to sell on SaddleUp and get paid.',
            'Buyers can now check out on your saddles. Here’s how getting paid works:',
            `When a saddle sells, the buyer’s payment is held safely while they get a 5-day inspection window after delivery. Once they confirm they’re keeping it (or the window ends), we send your money to the bank account you gave Stripe. You keep ${SELLER_KEEPS_PERCENT}% of the sale, and our fee never goes over $${SELLER_FEE_CAP_DOLLARS}.`,
            'Stripe usually deposits it in your bank within 2 business days.'
          ],
          button: ['Go to your dashboard', `${SITE}/dashboard`]
        }
      : {
          subject: 'We got your payout details',
          paras: [
            'Thanks for setting up payouts on SaddleUp. Your details went through to Stripe, our payment partner.',
            'Stripe is reviewing them now. That usually takes a few minutes, occasionally a day or two. You don’t need to do anything else.',
            'I’ll email you again as soon as you’re approved. Until then, buyers can see your saddles but can’t check out on them yet.'
          ],
          button: ['Go to your dashboard', `${SITE}/dashboard`]
        };

  const p = (t: string) => `<p style="font-size:15px;line-height:1.5;margin:0 0 14px">${t}</p>`;
  const html = `<div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#2b2118">
  ${emailLogo()}
  ${p(esc(hi))}
  ${content.paras.map((t) => p(esc(t))).join('\n  ')}
  <p style="margin:24px 0"><a href="${content.button[1]}" style="background:#2f4a3a;color:#fff;padding:10px 18px;border-radius:4px;text-decoration:none">${esc(content.button[0])}</a></p>
  ${p('Questions? Just hit reply. It comes straight to me.')}
  ${p('Happy riding,')}
  ${emailSignature()}
  <p style="font-size:12px;color:#7a6a5a;margin:24px 0 0">You’re getting this because you set up payouts to sell on SaddleUp.</p>
</div>`;
  const text = [hi, ...content.paras, `${content.button[0]}: ${content.button[1]}`, 'Questions? Just hit reply. It comes straight to me.', `Happy riding,\n\n${TEXT_SIGNATURE}`].join('\n\n');
  return { subject: content.subject, html, text };
}

/** Send one payout email for this seller's current Stripe account, unless it already went out. */
export async function sendPayoutEmailOnce(userId: string, kind: PayoutEmailKind) {
  try {
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('email, full_name, stripe_connect_account_id')
      .eq('id', userId)
      .single();
    if (!profile?.email || !profile.stripe_connect_account_id) return;

    // Claim first: a second call finds the row already there and stops.
    const key = `payouts:${kind}:${profile.stripe_connect_account_id}`;
    const { data: claimed } = await admin
      .from('notification_log')
      .upsert(
        { dedupe_key: key, order_id: null, user_id: userId, channel: 'email', template: `payouts_${kind}`, status: 'pending' },
        { onConflict: 'dedupe_key', ignoreDuplicates: true }
      )
      .select('id');
    if (!claimed?.length) return;

    const { subject, html, text } = payoutEmail(kind, profile.full_name);
    const result = await sendEmail({ to: profile.email, from: WELCOME_FROM, subject, html, text, idempotencyKey: key });
    await admin.from('notification_log').update({ status: result.status, detail: result.detail.slice(0, 500) }).eq('dedupe_key', key);
    if (result.status !== 'sent') console.error(`Payout ${kind} email not sent to ${userId}: ${result.status} ${result.detail}`);
  } catch (e) {
    console.error(`Payout ${kind} email failed for ${userId}`, e);
  }
}
