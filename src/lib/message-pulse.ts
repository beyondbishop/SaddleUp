// Server-only: message activity across the whole site for /admin/messages. How many messages and
// new conversations per day, who is sending, and which conversations are waiting on a reply.
// Reads with the service key; the page that uses it is admin-only.

import 'server-only';
import { createAdminClient } from '@/lib/supabase/server';
import { readAll, type StatRange } from '@/lib/listing-stats';
import { saddleLabel } from '@/lib/inbox';

const TZ = 'America/New_York';
/** A conversation counts as waiting once its last message has had no answer for this long. */
export const WAITING_HOURS = 24;

type Msg = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string; has_contact_info: boolean };
type Convo = { id: string; listing_id: string | null; buyer_id: string | null; seller_id: string | null; created_at: string };

export type Person = { id: string; name: string; email: string | null; isAdmin: boolean };

export type UserActivity = {
  person: Person;
  sent: number;
  received: number;
  /** Conversations they were in that had a message in the period. */
  conversations: number;
  /** Conversations they started (as the buyer) in the period. */
  started: number;
  /** Conversations where the other person wrote last, 24h+ ago, and they haven't answered. */
  waitingOnThem: number;
  lastSentAt: string | null;
};

export type ConvoSummary = {
  conversationId: string;
  saddle: string;
  slug: string | null;
  from: Person;
  to: Person;
  body: string;
  at: string;
};

export type MessagePulse = {
  totals: { messages: number; newConversations: number; activePeople: number; waiting: number };
  /** One entry per day of the period, oldest first, in Eastern time. */
  daily: { day: string; label: string; messages: number; newConversations: number }[];
  users: UserActivity[];
  waiting: ConvoSummary[];
  /** Messages with a phone number or email in them (hidden, or sent before hiding began), newest first. */
  contactShared: ConvoSummary[];
  recent: ConvoSummary[];
};

const dayKey = (iso: string | Date) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ }); // YYYY-MM-DD

function chunks<T>(xs: T[], n = 150) {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
}

export async function loadMessagePulse(days: StatRange): Promise<MessagePulse> {
  const admin = createAdminClient();
  const now = Date.now();
  const since = new Date(now - days * 86_400_000).toISOString();

  const [messages, newConvos] = await Promise.all([
    readAll<Msg>((from, to) =>
      admin
        .from('messages')
        .select('id, conversation_id, sender_id, body, created_at, has_contact_info')
        .gte('created_at', since)
        .order('created_at')
        .range(from, to) as unknown as PromiseLike<{ data: Msg[] | null; error: unknown }>
    ),
    readAll<{ id: string; created_at: string }>((from, to) =>
      admin
        .from('conversations')
        .select('id, created_at')
        .gte('created_at', since)
        .order('created_at')
        .range(from, to) as unknown as PromiseLike<{ data: { id: string; created_at: string }[] | null; error: unknown }>
    )
  ]);

  // The conversations those messages belong to (who's in them, which saddle).
  const convoIds = Array.from(new Set(messages.map((m) => m.conversation_id)));
  const convos = new Map<string, Convo>();
  for (const ids of chunks(convoIds)) {
    const { data } = await admin.from('conversations').select('id, listing_id, buyer_id, seller_id, created_at').in('id', ids);
    for (const c of (data ?? []) as Convo[]) convos.set(c.id, c);
  }

  const peopleIds = new Set<string>();
  const listingIds = new Set<string>();
  for (const c of Array.from(convos.values())) {
    if (c.buyer_id) peopleIds.add(c.buyer_id);
    if (c.seller_id) peopleIds.add(c.seller_id);
    if (c.listing_id) listingIds.add(c.listing_id);
  }
  for (const m of messages) peopleIds.add(m.sender_id);

  const people = new Map<string, Person>();
  for (const ids of chunks(Array.from(peopleIds))) {
    const { data } = await admin.from('profiles').select('id, full_name, email, is_admin').in('id', ids);
    for (const p of data ?? []) people.set(p.id, { id: p.id, name: p.full_name || p.email || 'Member', email: p.email, isAdmin: !!p.is_admin });
  }
  const listings = new Map<string, { label: string; slug: string | null }>();
  for (const ids of chunks(Array.from(listingIds))) {
    const { data } = await admin.from('listings').select('id, slug, model, seat_size, brands(name)').in('id', ids);
    for (const l of (data ?? []) as any[]) listings.set(l.id, { label: saddleLabel(l), slug: l.slug });
  }
  const person = (id: string | null): Person =>
    (id && people.get(id)) || { id: id ?? '', name: 'Deleted account', email: null, isAdmin: false };

  // Daily counts, with a zero for every day in the period.
  const daily: MessagePulse['daily'] = [];
  const index = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86_400_000);
    const key = dayKey(d);
    if (index.has(key)) continue;
    index.set(key, daily.length);
    daily.push({ day: key, label: d.toLocaleDateString('en-US', { timeZone: TZ, month: 'short', day: 'numeric' }), messages: 0, newConversations: 0 });
  }
  for (const m of messages) {
    const i = index.get(dayKey(m.created_at));
    if (i !== undefined) daily[i].messages++;
  }
  for (const c of newConvos) {
    const i = index.get(dayKey(c.created_at));
    if (i !== undefined) daily[i].newConversations++;
  }

  // Per person, and the last message of each conversation.
  const acc = new Map<string, UserActivity & { convoSet: Set<string> }>();
  const get = (id: string) => {
    let a = acc.get(id);
    if (!a) acc.set(id, (a = { person: person(id), sent: 0, received: 0, conversations: 0, started: 0, waitingOnThem: 0, lastSentAt: null, convoSet: new Set() }));
    return a;
  };
  const last = new Map<string, Msg>();
  for (const m of messages) {
    const c = convos.get(m.conversation_id);
    const sender = get(m.sender_id);
    sender.sent++;
    sender.lastSentAt = m.created_at; // messages are oldest first
    sender.convoSet.add(m.conversation_id);
    for (const other of [c?.buyer_id, c?.seller_id]) {
      if (other && other !== m.sender_id) {
        const o = get(other);
        o.received++;
        o.convoSet.add(m.conversation_id);
      }
    }
    last.set(m.conversation_id, m);
  }
  const newIds = new Set(newConvos.map((c) => c.id));
  for (const id of Array.from(newIds)) {
    const buyer = convos.get(id)?.buyer_id;
    if (buyer) get(buyer).started++;
  }

  const summary = (m: Msg): ConvoSummary => {
    const c = convos.get(m.conversation_id);
    const toId = c ? (c.buyer_id === m.sender_id ? c.seller_id : c.buyer_id) : null;
    const l = c?.listing_id ? listings.get(c.listing_id) : undefined;
    return { conversationId: m.conversation_id, saddle: l?.label ?? 'Saddle', slug: l?.slug ?? null, from: person(m.sender_id), to: person(toId), body: m.body, at: m.created_at };
  };

  const waiting: ConvoSummary[] = [];
  for (const m of Array.from(last.values())) {
    if (now - new Date(m.created_at).getTime() < WAITING_HOURS * 3_600_000) continue;
    const s = summary(m);
    if (!s.to.id) continue;
    waiting.push(s);
    get(s.to.id).waitingOnThem++;
  }
  waiting.sort((a, b) => a.at.localeCompare(b.at)); // longest wait first

  const users = Array.from(acc.values()).map(({ convoSet, ...u }) => ({ ...u, conversations: convoSet.size }));

  return {
    totals: {
      messages: messages.length,
      newConversations: newConvos.length,
      activePeople: new Set(messages.map((m) => m.sender_id)).size,
      waiting: waiting.length
    },
    daily,
    users,
    waiting,
    contactShared: messages.filter((m) => m.has_contact_info).reverse().map(summary),
    recent: messages.slice(-25).reverse().map(summary)
  };
}
