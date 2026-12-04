'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { goToSignIn } from '@/lib/return-to';
import { CONTACT_WARNING, hasContactInfo } from '@/lib/contact-info';

/** Tell the other person (email, and text if they opted in). keepalive lets it finish as we navigate away. */
export function alertRecipient(messageId: string) {
  fetch('/api/messages/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messageId }),
    keepalive: true
  }).catch(() => {});
}

export default function InquiryBox({ listingId, sellerId, buttonLabel = 'Ask a Question', autoFocus = false }: {
  listingId: string;
  /** null for an unclaimed saddle: the database routes the conversation to SaddleUp. */
  sellerId: string | null;
  buttonLabel?: string;
  autoFocus?: boolean;
}) {
  const supabase = createClient();
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);

    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      goToSignIn();
      return;
    }
    if (sellerId && user.id === sellerId) {
      setError("This is your own listing.");
      setSending(false);
      return;
    }

    // Find or create the conversation for this buyer + listing.
    let { data: convo } = await supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', listingId)
      .eq('buyer_id', user.id)
      .maybeSingle();

    if (!convo) {
      const { data: newConvo, error: convoError } = await supabase
        .from('conversations')
        // The database fills in the seller from the listing (SaddleUp, for an unclaimed saddle).
        .insert({ listing_id: listingId, buyer_id: user.id, seller_id: sellerId })
        .select('id')
        .single();
      if (convoError) {
        setError(convoError.message);
        setSending(false);
        return;
      }
      convo = newConvo;
    }

    const { data: sent, error: msgError } = await supabase
      .from('messages')
      .insert({ conversation_id: convo!.id, sender_id: user.id, body: message })
      .select('id')
      .single();

    setSending(false);
    if (msgError) return setError(msgError.message);
    alertRecipient(sent.id);
    router.push(`/messages/${convo!.id}`);
  }

  return (
    <form onSubmit={handleSend} className="mt-4">
      {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        required
        autoFocus={autoFocus}
        placeholder="Ask about tree fit, flocking, wear, shipping…"
        rows={3}
        className="w-full border rounded p-2 text-sm mb-2"
      />
      {hasContactInfo(message) && (
        <p role="status" className="text-xs text-saddle-ink bg-saddle-sand border border-saddle-line rounded p-2 mb-2">{CONTACT_WARNING}</p>
      )}
      <button type="submit" disabled={sending} className="bg-saddle-brown text-white px-4 py-2 rounded-md font-semibold text-sm">
        {sending ? 'Sending…' : buttonLabel}
      </button>
    </form>
  );
}
