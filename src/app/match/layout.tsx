import type { Metadata } from 'next';

// /match is a client page, so its title and canonical live here.
export const metadata: Metadata = {
  title: 'Find My Fit: Saddle Seat Size and Tree Width Calculator',
  description:
    "Enter your horse's back width and your inseam to see the saddle tree width and seat size most likely to fit, then shop used saddles in that range.",
  alternates: { canonical: '/match' }
};

export default function MatchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
