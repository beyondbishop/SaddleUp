import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getViewer } from '@/lib/roles';
import { parseRange, STAT_RANGES, type StatRange } from '@/lib/listing-stats';
import { loadMessagePulse, WAITING_HOURS, type ConvoSummary, type UserActivity } from '@/lib/message-pulse';
import { shortWhen } from '@/lib/inbox';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Messages', robots: { index: false } };

const SORTS = ['sent', 'received', 'conversations', 'waitingOnThem'] as const;
type Sort = (typeof SORTS)[number];
const parseSort = (v: unknown): Sort => (SORTS as readonly string[]).includes(String(v)) ? (v as Sort) : 'sent';

/** Read-only view of someone's messages, opened at one conversation. */
const viewAs = (userId: string, conversationId?: string) =>
  `/admin/users/${userId}?tab=messages${conversationId ? `&c=${conversationId}` : ''}`;

export default async function AdminMessagesPage({ searchParams }: { searchParams: { days?: string; sort?: string } }) {
  const { user, isAdmin } = await getViewer();
  if (!user) redirect('/auth/login?next=/admin/messages');
  if (!isAdmin) redirect('/');

  const days = parseRange(searchParams.days);
  const sort = parseSort(searchParams.sort);
  const pulse = await loadMessagePulse(days);
  const href = (d: StatRange, s: Sort) => `/admin/messages?days=${d}&sort=${s}`;
  const users = [...pulse.users].sort(
    (a, b) => b[sort] - a[sort] || b.sent - a.sent || a.person.name.localeCompare(b.person.name)
  );
  const max = Math.max(1, ...pulse.daily.map((d) => d.messages));
  const now = new Date();

  const Th = ({ col, label }: { col: Sort; label: string }) => (
    <th scope="col" className="px-3 py-2 text-right font-normal" aria-sort={sort === col ? 'descending' : undefined}>
      <Link href={href(days, col)} className={`whitespace-nowrap hover:text-saddle-ink ${sort === col ? 'text-saddle-ink font-semibold' : ''}`}>
        {label}
        {sort === col ? ' ↓' : ''}
      </Link>
    </th>
  );

  return (
    <div className="py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-saddle-ink">Messages</h1>
          <p className="text-sm text-saddle-muted mt-1 max-w-2xl">
            How much people are messaging, who&apos;s sending, and which conversations are waiting on a reply. Click a
            name to see their inbox, read-only.
          </p>
        </div>
        <nav aria-label="Time range" className="flex rounded border border-saddle-line overflow-hidden text-sm">
          {STAT_RANGES.map((d) => (
            <Link
              key={d}
              href={href(d, sort)}
              aria-current={d === days ? 'page' : undefined}
              className={`px-3 py-1.5 ${d === days ? 'bg-saddle-brown text-saddle-cream' : 'bg-saddle-paper text-saddle-nav hover:bg-saddle-sand'}`}
            >
              {d} days
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            ['Messages sent', pulse.totals.messages],
            ['New conversations', pulse.totals.newConversations],
            ['People messaging', pulse.totals.activePeople],
            [`Waiting ${WAITING_HOURS}h+ for a reply`, pulse.totals.waiting]
          ] as const
        ).map(([label, n]) => (
          <div key={label} className="bg-saddle-paper border border-saddle-line rounded p-4">
            <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-saddle-gold">{label}</div>
            <div className="font-serif text-3xl text-saddle-ink tabular-nums">{n.toLocaleString()}</div>
          </div>
        ))}
      </div>

      <section className="bg-saddle-paper border border-saddle-line rounded p-4">
        <h2 className="font-semibold text-saddle-ink">Messages per day</h2>
        <p className="text-xs text-saddle-muted mb-3">Busiest day: {max.toLocaleString()} {max === 1 ? 'message' : 'messages'}. Hover a bar for the day.</p>
        <div className="flex items-end h-40 gap-[2px] border-b border-saddle-line" role="img" aria-label={`Messages per day over the last ${days} days`}>
          {pulse.daily.map((d) => (
            <div key={d.day} className="group relative flex-1 h-full flex items-end" title={`${d.label}: ${d.messages} messages, ${d.newConversations} new conversations`}>
              <div
                className="w-full rounded-t-[4px] bg-saddle-green group-hover:bg-saddle-green-dark"
                style={{ height: d.messages ? `${Math.max(3, (d.messages / max) * 100)}%` : 0 }}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-saddle-muted mt-1">
          <span>{pulse.daily[0]?.label}</span>
          <span>Today</span>
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-saddle-muted">Show as a table</summary>
          <table className="mt-2 text-sm">
            <thead className="text-saddle-muted">
              <tr>
                <th className="pr-6 text-left font-normal">Day</th>
                <th className="pr-6 text-right font-normal">Messages</th>
                <th className="text-right font-normal">New conversations</th>
              </tr>
            </thead>
            <tbody>
              {[...pulse.daily].reverse().map((d) => (
                <tr key={d.day}>
                  <td className="pr-6">{d.label}</td>
                  <td className="pr-6 text-right tabular-nums">{d.messages}</td>
                  <td className="text-right tabular-nums">{d.newConversations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <section>
        <h2 className="font-semibold text-saddle-ink mb-2">Waiting on a reply</h2>
        {pulse.waiting.length === 0 ? (
          <p className="text-sm text-saddle-muted bg-saddle-paper border border-saddle-line rounded px-4 py-3">
            Nothing waiting. Every conversation from the last {days} days has an answer, or is less than {WAITING_HOURS} hours old.
          </p>
        ) : (
          <ConvoList items={pulse.waiting} now={now} waiting />
        )}
      </section>

      {pulse.contactShared.length > 0 && (
        <section>
          <h2 className="font-semibold text-saddle-ink">Phone numbers or emails shared</h2>
          <p className="text-xs text-saddle-muted mb-2">
            People trying to take a conversation off SaddleUp. New ones are hidden automatically; ones sent before
            that went through as written.
          </p>
          <ConvoList items={pulse.contactShared} now={now} />
        </section>
      )}

      <section>
        <h2 className="font-semibold text-saddle-ink mb-2">Messages by person</h2>
        {users.length === 0 ? (
          <p className="text-sm text-saddle-muted">No messages in the last {days} days.</p>
        ) : (
          <div className="bg-saddle-paper border border-saddle-line rounded overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-saddle-muted border-b border-saddle-line">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-normal">Person</th>
                  <Th col="sent" label="Sent" />
                  <Th col="received" label="Received" />
                  <Th col="conversations" label="Conversations" />
                  <Th col="waitingOnThem" label="Owes a reply" />
                  <th scope="col" className="px-3 py-2 text-right font-normal">Last sent</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <PersonRow key={u.person.id} u={u} now={now} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="font-semibold text-saddle-ink mb-2">Latest messages</h2>
        {pulse.recent.length === 0 ? (
          <p className="text-sm text-saddle-muted">No messages in the last {days} days.</p>
        ) : (
          <ConvoList items={pulse.recent} now={now} />
        )}
      </section>
    </div>
  );
}

function PersonRow({ u, now }: { u: UserActivity; now: Date }) {
  return (
    <tr className="border-b border-saddle-line last:border-0 align-top">
      <td className="px-3 py-2.5">
        {u.person.id ? (
          <Link href={viewAs(u.person.id)} className="text-saddle-ink underline hover:text-saddle-brown">
            {u.person.name}
          </Link>
        ) : (
          u.person.name
        )}
        {u.person.isAdmin && <span className="ml-1 text-xs text-saddle-muted">· SaddleUp</span>}
        {u.started > 0 && <div className="text-xs text-saddle-muted">Started {u.started} as a buyer</div>}
      </td>
      <td className="px-3 py-2.5 text-right tabular-nums">{u.sent}</td>
      <td className="px-3 py-2.5 text-right tabular-nums">{u.received}</td>
      <td className="px-3 py-2.5 text-right tabular-nums">{u.conversations}</td>
      <td className="px-3 py-2.5 text-right tabular-nums">
        {u.waitingOnThem > 0 ? <span className="font-semibold text-red-800">{u.waitingOnThem}</span> : 0}
      </td>
      <td className="px-3 py-2.5 text-right text-saddle-muted whitespace-nowrap">{u.lastSentAt ? shortWhen(u.lastSentAt, now) : '—'}</td>
    </tr>
  );
}

function ConvoList({ items, now, waiting = false }: { items: ConvoSummary[]; now: Date; waiting?: boolean }) {
  return (
    <ul className="bg-saddle-paper border border-saddle-line rounded divide-y divide-saddle-line">
      {items.map((m) => (
        <li key={`${m.conversationId}-${m.at}`} className="px-4 py-3 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p>
              <Link href={viewAs(m.from.id, m.conversationId)} className="font-semibold text-saddle-ink underline">{m.from.name}</Link>
              <span className="text-saddle-muted"> to </span>
              {m.to.id ? (
                <Link href={viewAs(m.to.id, m.conversationId)} className="font-semibold text-saddle-ink underline">{m.to.name}</Link>
              ) : (
                <span className="font-semibold">{m.to.name}</span>
              )}
              <span className="text-saddle-muted"> about </span>
              {m.slug ? <Link href={`/saddles/${m.slug}`} className="underline">{m.saddle}</Link> : m.saddle}
            </p>
            <span className={`text-xs whitespace-nowrap ${waiting ? 'text-red-800 font-semibold' : 'text-saddle-muted'}`}>
              {waiting ? `Waiting since ${shortWhen(m.at, now)}` : shortWhen(m.at, now)}
            </span>
          </div>
          <p className="text-saddle-body line-clamp-2 mt-0.5">{m.body}</p>
          {waiting && m.to.isAdmin && <p className="text-xs text-saddle-muted mt-0.5">This one is waiting on SaddleUp (you).</p>}
        </li>
      ))}
    </ul>
  );
}
