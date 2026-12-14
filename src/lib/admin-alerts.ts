// Emails to SaddleUp admins when something new needs a look:
//   - "new_user":    someone just joined (once per person, when their email is confirmed)
//   - "new_listing": a seller just added a saddle, and it's waiting for approval
// Goes to the email on every admin's profile.
// Never throws: an alert must never block a sign-up or a listing save.
// Each alert is logged in notification_log (once per admin per event), so a repeat call sends nothing.
// (Texts were tried first; they're paused with the rest of SaddleUp's texts. See lib/texts.ts.)
import { createAdminClient } from '@/lib/supabase/server';
import { sendEmail } from '@/lib/messaging';

export type AdminAlertKind = 'new_user' | 'new_listing';

const RAW_SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://saddleup.me').replace(/\/$/, '');
const SITE = RAW_SITE.includes('localhost') ? 'https://saddleup.me' : RAW_SITE;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const usd = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

type Alert = { subject: string; lines: string[]; button: string; url: string };

async function buildAlert(kind: AdminAlertKind, id: string): Promise<Alert | null> {
  const admin = createAdminClient();
  if (kind === 'new_user') {
    const { data: p } = await admin.from('profiles').select('full_name, email').eq('id', id).maybeSingle();
    if (!p) return null;
    const name = p.full_name?.trim() || 'No name yet';
    return {
      subject: `New SaddleUp member: ${p.full_name?.trim() || p.email || 'someone new'}`,
      lines: [`${name} just joined SaddleUp.`, p.email ? `Email: ${p.email}` : ''].filter(Boolean),
      button: 'See them in Users',
      url: `${SITE}/admin/users/${id}`
    };
  }
  const { data: l } = await admin
    .from('listings')
    .select('status, seat_size, model, price_cents, seller_id, brands(name)')
    .eq('id', id)
    .maybeSingle();
  if (!l || l.status !== 'draft') return null; // only saddles waiting for approval
  const brand = (l.brands as { name?: string } | null)?.name;
  const saddle = `${l.seat_size ? `${l.seat_size}" ` : ''}${brand && brand !== 'Other' ? `${brand} ` : ''}${l.model ?? 'saddle'}`.trim();
  let seller = '';
  if (l.seller_id) {
    const { data: s } = await admin.from('profiles').select('full_name, email').eq('id', l.seller_id).maybeSingle();
    seller = [s?.full_name?.trim(), s?.email].filter(Boolean).join(' · ');
  }
  return {
    subject: `Saddle to approve: ${saddle}`,
    lines: [
      `A new saddle is waiting for your approval: ${saddle}${l.price_cents ? `, ${usd(l.price_cents)}` : ''}.`,
      seller ? `Seller: ${seller}` : ''
    ].filter(Boolean),
    button: 'Review it',
    url: `${SITE}/admin/listings?status=draft`
  };
}

export async function alertAdmins(kind: AdminAlertKind, id: string): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: admins } = await admin.from('profiles').select('id, email').eq('is_admin', true);
    const reachable = (admins ?? []).filter((a: any) => a.email);
    if (!reachable.length) return;
    const alert = await buildAlert(kind, id);
    if (!alert) return;
    const html = `<div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#2b2118">
  ${alert.lines.map((t) => `<p style="font-size:15px;line-height:1.5;margin:0 0 12px">${esc(t)}</p>`).join('\n  ')}
  <p style="margin:18px 0"><a href="${alert.url}" style="background:#2f4a3a;color:#fff;padding:10px 18px;border-radius:4px;text-decoration:none">${esc(alert.button)}</a></p>
  <p style="font-size:12px;color:#7a6a5a">You get this because you're a SaddleUp admin.</p>
</div>`;
    const text = [...alert.lines, `${alert.button}: ${alert.url}`].join('\n\n');
    for (const a of reachable) {
      const key = `admin:${kind}:${id}:${a.id}:email`;
      // Claim this alert first; a repeat call finds the row already there and stops.
      const { data: claimed } = await admin
        .from('notification_log')
        .upsert(
          { dedupe_key: key, order_id: null, user_id: a.id, channel: 'email', template: `admin_${kind}`, status: 'pending' },
          { onConflict: 'dedupe_key', ignoreDuplicates: true }
        )
        .select('id');
      if (!claimed?.length) continue;
      const result = await sendEmail({ to: a.email, subject: alert.subject, html, text, idempotencyKey: key });
      await admin.from('notification_log').update({ status: result.status, detail: result.detail.slice(0, 500) }).eq('dedupe_key', key);
      if (result.status !== 'sent') console.warn(`Admin alert ${kind} ${id} to ${a.id}: ${result.status} (${result.detail})`);
    }
  } catch (e) {
    console.error(`Admin alert ${kind} for ${id} failed`, e);
  }
}
