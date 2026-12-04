import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/server';
import { getViewer } from '@/lib/roles';
import { isUuid } from '@/lib/lists-server';
import { loadInbox, saddleLabel, shortWhen } from '@/lib/inbox';
import { getSellerChips } from '@/lib/avatar';
import InboxShell from '@/components/messages/InboxShell';
import MessageThread from '@/components/MessageThread';
import { DISCIPLINE_LABELS, type Discipline } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'View as user', robots: { index: false } };

// "View as": an admin sees one member's account the way they do (their inbox, listings, saved
// saddles and orders) to help troubleshoot. Strictly read-only. Nothing here signs in as them or
// writes anything: data is read with the service key, opening a thread doesn't mark it read, and
// the reply box is hidden.

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'messages', label: 'Messages' },
  { key: 'listings', label: 'Listings & saved' },
  { key: 'orders', label: 'Orders' }
] as const;
type Tab = (typeof TABS)[number]['key'];

const STATUS: Record<string, string> = {
  draft: 'Awaiting review',
  unclaimed: 'Unclaimed',
  active: 'Live',
  pending_sale: 'Sale pending',
  sold: 'Sold',
  removed: 'Removed'
};
const money = (cents: number | null | undefined) => (cents == null ? '—' : `$${Math.round(cents / 100).toLocaleString()}`);
const date = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/New_York' }) : '—');

export default async function ViewAsUserPage({ params, searchParams }: { params: { id: string }; searchParams: { tab?: string; c?: string } }) {
  const { user, isAdmin } = await getViewer();
  if (!user) redirect(`/auth/login?next=/admin/users/${params.id}`);
  if (!isAdmin) redirect('/');
  if (!isUuid(params.id)) return notFound();

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id, full_name, email, phone, is_admin, stripe_connect_onboarded, created_at, member_intent, disciplines')
    .eq('id', params.id)
    .maybeSingle();
  if (!profile) return notFound();

  const tab: Tab = (TABS.some((t) => t.key === searchParams.tab) ? searchParams.tab : 'overview') as Tab;
  const base = `/admin/users/${profile.id}`;
  const name = profile.full_name || profile.email || 'This member';
  const first = name.split(' ')[0];

  const [inbox, { data: authUser }] = await Promise.all([loadInbox(admin, profile.id), admin.auth.admin.getUserById(profile.id)]);
  const unread = inbox.reduce((n, e) => n + e.thread.unread, 0);

  return (
    <div className="py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-saddle-sand border border-saddle-line rounded-lg px-4 py-3">
        <p className="text-sm text-saddle-ink">
          <span className="font-semibold">Viewing as {name}</span>
          <span className="text-saddle-muted"> · read-only. You can look around, but you can&apos;t send, buy or change anything as them.</span>
        </p>
        <Link href={`/admin/users?q=${encodeURIComponent(profile.email ?? name)}`} className="text-sm font-semibold underline text-saddle-brown">
          Exit
        </Link>
      </div>

      <nav aria-label="Their account" className="flex gap-1 overflow-x-auto border-b border-saddle-line">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`${base}?tab=${t.key}`}
            aria-current={tab === t.key ? 'page' : undefined}
            className={`whitespace-nowrap px-3 py-2 text-sm border-b-2 -mb-px ${
              tab === t.key ? 'border-saddle-brown text-saddle-ink font-semibold' : 'border-transparent text-saddle-muted hover:text-saddle-ink'
            }`}
          >
            {t.label}
            {t.key === 'messages' && inbox.length > 0 && <span className="ml-1 text-saddle-muted">{inbox.length}</span>}
          </Link>
        ))}
      </nav>

      {tab === 'overview' && (
        <Overview
          profile={profile}
          lastSignIn={authUser?.user?.last_sign_in_at ?? null}
          bannedUntil={authUser?.user?.banned_until ?? null}
          threads={inbox.length}
          unread={unread}
          base={base}
        />
      )}
      {tab === 'messages' && <Messages inbox={inbox} userId={profile.id} first={first} base={base} openId={searchParams.c} />}
      {tab === 'listings' && <Listings userId={profile.id} first={first} />}
      {tab === 'orders' && <Orders userId={profile.id} first={first} />}
    </div>
  );
}

async function Overview({
  profile,
  lastSignIn,
  bannedUntil,
  threads,
  unread,
  base
}: {
  profile: any;
  lastSignIn: string | null;
  bannedUntil: string | null;
  threads: number;
  unread: number;
  base: string;
}) {
  const admin = createAdminClient();
  const [listings, live, saved, bought, sold, sent] = await Promise.all([
    admin.from('listings').select('id', { count: 'exact', head: true }).eq('seller_id', profile.id),
    admin.from('listings').select('id', { count: 'exact', head: true }).eq('seller_id', profile.id).in('status', ['active', 'pending_sale']),
    admin.from('buyer_list_items').select('listing_id').eq('user_id', profile.id),
    admin.from('orders').select('id', { count: 'exact', head: true }).eq('buyer_id', profile.id).neq('status', 'pending'),
    admin.from('orders').select('id', { count: 'exact', head: true }).eq('seller_id', profile.id).neq('status', 'pending'),
    admin.from('messages').select('id', { count: 'exact', head: true }).eq('sender_id', profile.id)
  ]);
  const savedCount = new Set((saved.data ?? []).map((r) => r.listing_id)).size;
  const frozen = bannedUntil && new Date(bannedUntil).getTime() > Date.now();
  const disciplines = ((profile.disciplines ?? []) as Discipline[]).map((d) => DISCIPLINE_LABELS[d]).join(', ');

  const facts: [string, React.ReactNode][] = [
    ['Email', profile.email ?? '—'],
    ['Phone', profile.phone ?? '—'],
    ['Joined', date(profile.created_at)],
    ['Last signed in', lastSignIn ? `${date(lastSignIn)} (${shortWhen(lastSignIn)})` : 'Never'],
    ['Why they joined', { buying: 'Looking for a saddle', selling: 'Selling', both: 'Looking and selling' }[profile.member_intent as string] ?? 'Didn’t say'],
    ['Rides', disciplines || '—'],
    ['Payouts', profile.stripe_connect_onboarded ? 'Set up' : 'Not set up'],
    ['Account', frozen ? <span className="font-semibold text-red-800">Frozen</span> : profile.is_admin ? 'Admin' : 'Member']
  ];
  const tiles: [string, number, string][] = [
    ['Conversations', threads, `${base}?tab=messages`],
    ['Unread for them', unread, `${base}?tab=messages`],
    ['Messages sent', sent.count ?? 0, `${base}?tab=messages`],
    ['Listings', listings.count ?? 0, `${base}?tab=listings`],
    ['Live now', live.count ?? 0, `${base}?tab=listings`],
    ['Saved saddles', savedCount, `${base}?tab=listings`],
    ['Bought', bought.count ?? 0, `${base}?tab=orders`],
    ['Sold', sold.count ?? 0, `${base}?tab=orders`]
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {tiles.map(([label, n, href]) => (
          <Link key={label} href={href} className="bg-saddle-paper border border-saddle-line rounded p-4 hover:bg-saddle-sand">
            <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-saddle-gold">{label}</div>
            <div className="font-serif text-3xl text-saddle-ink tabular-nums">{n.toLocaleString()}</div>
          </Link>
        ))}
      </div>
      <dl className="bg-saddle-paper border border-saddle-line rounded p-4 grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
        {facts.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="text-saddle-muted w-32 shrink-0">{k}</dt>
            <dd className="text-saddle-ink break-all">{v}</dd>
          </div>
        ))}
      </dl>
      {(listings.count ?? 0) > 0 && (
        <p className="text-sm">
          <Link href={`/sellers/${profile.id}`} className="underline text-saddle-brown">Their public seller page</Link>
        </p>
      )}
    </div>
  );
}

async function Messages({
  inbox,
  userId,
  first,
  base,
  openId
}: {
  inbox: Awaited<ReturnType<typeof loadInbox>>;
  userId: string;
  first: string;
  base: string;
  openId?: string;
}) {
  const link = (conversationId: string) => `${base}?tab=messages&c=${conversationId}`;
  const entry = openId && isUuid(openId) ? inbox.find((e) => e.thread.saddles.some((s) => s.conversationId === openId)) : undefined;
  const me = entry ? (await getSellerChips([userId]))[userId] : undefined;

  return (
    <InboxShell threads={inbox.map((e) => e.thread)} userId={userId} activeOtherId={entry?.thread.otherId ?? null} hrefFor={link} heading={null}>
      {entry ? (
        <MessageThread
          key={entry.thread.otherId}
          other={{ id: entry.thread.otherId, name: entry.thread.name, initials: entry.thread.initials, avatarUrl: entry.thread.avatarUrl }}
          me={{ id: userId, name: me?.firstName ?? first, initials: me?.initials ?? '?', avatarUrl: me?.avatarUrl ?? null }}
          otherIsSeller={entry.thread.isSeller}
          otherIsSaddleUp={entry.thread.isSaddleUp}
          saddles={entry.thread.saddles}
          initialMessages={entry.messages}
          defaultConversationId={openId!}
          readOnly
          backHref={`${base}?tab=messages`}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center p-8 text-center text-sm text-saddle-muted">
          {inbox.length ? `Choose a conversation to read it as ${first} sees it.` : `${first} has no conversations yet.`}
        </div>
      )}
    </InboxShell>
  );
}

async function Listings({ userId, first }: { userId: string; first: string }) {
  const admin = createAdminClient();
  const [{ data: listings }, { data: saved }] = await Promise.all([
    admin
      .from('listings')
      .select('id, slug, status, model, seat_size, price_cents, created_at, updated_at, brands(name)')
      .eq('seller_id', userId)
      .order('created_at', { ascending: false }),
    admin
      .from('buyer_list_items')
      .select('listing_id, created_at, listings(id, slug, status, model, seat_size, price_cents, brands(name))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
  ]);
  const seen = new Set<string>();
  const savedRows = ((saved ?? []) as any[]).filter((r) => r.listings && !seen.has(r.listing_id) && seen.add(r.listing_id));

  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-semibold text-saddle-ink mb-2">Selling ({(listings ?? []).length})</h2>
        {(listings ?? []).length === 0 ? (
          <p className="text-sm text-saddle-muted">{first} hasn&apos;t listed a saddle.</p>
        ) : (
          <ul className="bg-saddle-paper border border-saddle-line rounded divide-y divide-saddle-line text-sm">
            {((listings ?? []) as any[]).map((l) => (
              <li key={l.id} className="px-4 py-3 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-semibold text-saddle-ink">{saddleLabel(l)}</p>
                  <p className="text-xs text-saddle-muted">
                    {STATUS[l.status] ?? l.status} · {money(l.price_cents)} · listed {date(l.created_at)} · changed {date(l.updated_at)}
                  </p>
                </div>
                <p className="flex gap-3 text-sm">
                  {l.slug && <Link href={`/saddles/${l.slug}`} className="underline">View listing</Link>}
                  <Link href={`/dashboard/listings/${l.id}/stats`} className="underline">Stats</Link>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="font-semibold text-saddle-ink mb-2">Saved saddles ({savedRows.length})</h2>
        {savedRows.length === 0 ? (
          <p className="text-sm text-saddle-muted">{first} hasn&apos;t saved any saddles.</p>
        ) : (
          <ul className="bg-saddle-paper border border-saddle-line rounded divide-y divide-saddle-line text-sm">
            {savedRows.map((r) => (
              <li key={r.listing_id} className="px-4 py-3 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-semibold text-saddle-ink">{saddleLabel(r.listings)}</p>
                  <p className="text-xs text-saddle-muted">
                    {STATUS[r.listings.status] ?? r.listings.status} · {money(r.listings.price_cents)} · saved {date(r.created_at)}
                  </p>
                </div>
                {r.listings.slug && <Link href={`/saddles/${r.listings.slug}`} className="underline">View listing</Link>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

async function Orders({ userId, first }: { userId: string; first: string }) {
  const admin = createAdminClient();
  const { data } = await admin
    .from('orders')
    .select('id, buyer_id, seller_id, status, payout_status, sale_price_cents, created_at, listings(slug, model, seat_size, brands(name))')
    .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
    .order('created_at', { ascending: false });
  const orders = (data ?? []) as any[];
  const section = (title: string, rows: any[], empty: string) => (
    <section>
      <h2 className="font-semibold text-saddle-ink mb-2">{title} ({rows.length})</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-saddle-muted">{empty}</p>
      ) : (
        <ul className="bg-saddle-paper border border-saddle-line rounded divide-y divide-saddle-line text-sm">
          {rows.map((o) => (
            <li key={o.id} className="px-4 py-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="font-semibold text-saddle-ink">{saddleLabel(o.listings)}</p>
                <p className="text-xs text-saddle-muted">
                  {money(o.sale_price_cents)} · payment {o.status} · payout {o.payout_status} · {date(o.created_at)}
                </p>
              </div>
              {o.listings?.slug && <Link href={`/saddles/${o.listings.slug}`} className="underline">View listing</Link>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
  return (
    <div className="space-y-6">
      {section('Bought', orders.filter((o) => o.buyer_id === userId), `${first} hasn’t bought anything.`)}
      {section('Sold', orders.filter((o) => o.seller_id === userId), `${first} hasn’t sold anything.`)}
      <p className="text-xs text-saddle-muted">
        Full order details and actions are on the <Link href="/admin/orders" className="underline">Orders</Link> tab.
      </p>
    </div>
  );
}
