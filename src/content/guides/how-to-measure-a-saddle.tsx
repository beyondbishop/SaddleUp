import { SELLER_FEE_PERCENT } from '@/lib/fees';
import { A, Callout, CTA, H2, H3, OL, P, UL } from '@/components/guides/Prose';
import type { Guide } from './types';
import SeatSizeCalculator from '@/components/guides/SeatSizeCalculator';

const SELL = '/dashboard';

const faqs: Guide['faqs'] = [
  {
    q: 'What size saddle do I need?',
    a: 'Measure your thigh sitting on a hard chair, from the back of your seat to the back of your knee. Under 16.5" is usually a 15" English seat, 16.5–18.5" a 16", 18.5–20" a 16.5", 20–21.5" a 17", 21.5–23" a 17.5", and over 23" an 18" or bigger. Go about 2" smaller for western. Then sit in it: your knee should land around the middle of the knee roll.'
  },
  {
    q: 'How do I measure the seat of an English saddle?',
    a: 'Run a straight tape from the nailhead on the side of the pommel to the center of the back of the cantle, without letting it sag into the seat. Measure both sides, since the nailheads aren’t always level, and round to the nearest half inch.'
  },
  {
    q: 'How do I measure a western saddle seat?',
    a: 'Measure from the back of the swell, where it meets the seat, to the top of the cantle just in front of the binding. Most adult western seats are 14" to 17".'
  },
  {
    q: 'How do western and English seat sizes compare?',
    a: 'A western seat usually runs about 2" smaller than the English seat that fits the same rider, so a 17" English rider is typically a 15" western rider.'
  },
  {
    q: 'Where is the size stamped on an English saddle?',
    a: 'Lift the flap and look on the skirt near the stirrup bar, on the panel, or on a small metal plate. Some brands put a nameplate on the back of the cantle. The stamp usually shows the seat size, the tree width, a flap code and a serial number.'
  },
  {
    q: 'Is a medium tree the same in every brand?',
    a: 'No. Tree labels and even centimeter sizes don’t translate between brands, because makers measure at different points and shape their trees differently. Measure point to point yourself and keep the brand’s stamp alongside it.'
  },
  {
    q: 'How do I measure my horse for a saddle?',
    a: 'Mold a flexible curve over the withers about three fingers behind the shoulder blade and trace the shape onto cardboard; that shows the width and angle the tree needs. Then follow the last rib up to the spine and mark it: the saddle panels shouldn’t go past that point.'
  },
  {
    q: 'How do I measure the gullet of a western saddle?',
    a: 'Measure straight across between the bars at about the height of the front conchos, and check the bar stamp. Classic reference widths: about 5¾" regular quarter horse, 6" semi quarter horse, 6¼–6½" full quarter horse, 6¾–7" extra wide.'
  }
];

/** A simple labeled diagram. Lines in gold are the measurements. */
function Figure({ caption, children, viewBox }: { caption: string; children: React.ReactNode; viewBox: string }) {
  return (
    <figure className="my-7">
      <svg viewBox={viewBox} role="img" aria-label={caption} className="w-full max-w-xl mx-auto block text-saddle-brown">
        {children}
      </svg>
      <figcaption className="text-sm text-saddle-muted text-center mt-2">{caption}</figcaption>
    </figure>
  );
}

const GOLD = '#b8893c';

function SeatDiagram() {
  return (
    <Figure viewBox="0 0 520 220" caption="Seat size: from the nailhead beside the pommel to the center of the cantle.">
      {/* seat outline, top view */}
      <path d="M90 110 C 90 60, 160 40, 260 45 C 370 50, 450 70, 455 110 C 450 150, 370 170, 260 175 C 160 180, 90 160, 90 110 Z" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M120 110 C 125 85, 150 75, 175 75" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.5" />
      <text x="70" y="40" fontSize="15" fill="currentColor">Pommel (front)</text>
      <text x="400" y="40" fontSize="15" fill="currentColor">Cantle (back)</text>
      {/* nailhead */}
      <circle cx="118" cy="80" r="6" fill={GOLD} />
      <text x="40" y="200" fontSize="14" fill="currentColor">Nailhead / screw on the side of the pommel</text>
      <line x1="80" y1="185" x2="114" y2="88" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      {/* cantle center */}
      <circle cx="455" cy="110" r="6" fill={GOLD} />
      {/* measurement */}
      <line x1="118" y1="80" x2="455" y2="110" stroke={GOLD} strokeWidth="3" strokeDasharray="8 6" />
      <text x="250" y="80" fontSize="16" fontWeight="600" fill={GOLD}>Seat size (inches)</text>
    </Figure>
  );
}

function TreeDiagram() {
  return (
    <Figure viewBox="0 0 520 260" caption="Tree width: straight across between the tips of the tree points, under the flaps.">
      {/* front view of the pommel and points */}
      <path d="M260 40 L 150 200" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" />
      <path d="M260 40 L 370 200" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" />
      <path d="M215 40 Q 260 10 305 40" fill="none" stroke="currentColor" strokeWidth="4" />
      <text x="200" y="28" fontSize="15" fill="currentColor">Pommel</text>
      <text x="30" y="120" fontSize="15" fill="currentColor">Tree point</text>
      <line x1="105" y1="125" x2="195" y2="135" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      <circle cx="150" cy="200" r="7" fill={GOLD} />
      <circle cx="370" cy="200" r="7" fill={GOLD} />
      <line x1="150" y1="200" x2="370" y2="200" stroke={GOLD} strokeWidth="3" strokeDasharray="8 6" />
      <text x="170" y="230" fontSize="16" fontWeight="600" fill={GOLD}>Point to point (cm)</text>
    </Figure>
  );
}

function FlapDiagram() {
  return (
    <Figure viewBox="0 0 520 260" caption="Flap length: from the stirrup bar down to the bottom edge of the flap.">
      {/* side view: seat line and flap */}
      <path d="M60 70 C 140 40, 300 40, 460 60" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M150 75 C 150 75, 120 170, 140 230 L 300 230 C 300 170, 280 110, 270 70" fill="none" stroke="currentColor" strokeWidth="3" />
      <rect x="185" y="66" width="34" height="12" rx="3" fill={GOLD} />
      <text x="230" y="40" fontSize="15" fill="currentColor">Stirrup bar</text>
      <line x1="228" y1="44" x2="210" y2="64" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      <line x1="202" y1="80" x2="202" y2="230" stroke={GOLD} strokeWidth="3" strokeDasharray="8 6" />
      <text x="320" y="160" fontSize="16" fontWeight="600" fill={GOLD}>Flap length (inches)</text>
      <text x="320" y="185" fontSize="14" fill="currentColor">Note if it&apos;s cut forward</text>
    </Figure>
  );
}

function Body() {
  return (
    <>
      <P>
        Every saddle has two numbers that matter. Seat size, in inches, is about you. Tree width is about your horse.
        Get both right and you&apos;re most of the way to a saddle that works; get either one wrong and no amount of
        good leather will save it. SaddleUp started because a custom saddle didn&apos;t fit our horse, so we care a lot
        about this part.
      </P>

      <H2 id="size-chart">What size saddle do you need?</H2>
      <P>
        Your seat size follows the length of your thigh, not your height or your jeans size. Sit on a hard kitchen chair
        with your feet flat and your knees level with your hips, and measure from the back of your seat to the back of
        your knee.
      </P>
      <div className="my-6 overflow-x-auto">
        <table className="w-full text-[15px] border-collapse">
          <thead>
            <tr className="border-b-2 border-saddle-brown/30 text-left">
              <th className="py-2 pr-4">Thigh length</th>
              <th className="py-2 pr-4">English seat</th>
              <th className="py-2">Western seat</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Under 16.5" (42 cm)', '15"', '13"'],
              ['16.5"–18.5" (42–47 cm)', '16"', '14"'],
              ['18.5"–20" (47–51 cm)', '16.5"', '14.5"'],
              ['20"–21.5" (51–55 cm)', '17"', '15"'],
              ['21.5"–23" (55–58 cm)', '17.5"', '15.5"'],
              ['Over 23" (58 cm)', '18"+', '16"+']
            ].map(([t, e, w]) => (
              <tr key={t} className="border-b border-saddle-brown/10">
                <td className="py-2 pr-4">{t}</td>
                <td className="py-2 pr-4">{e}</td>
                <td className="py-2">{w}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SeatSizeCalculator />
      <P>
        The chart gets you to the right rack. Sitting in the saddle tells you the rest. In an English saddle, with your
        stirrups at your normal length, your knee should land around the middle of the knee roll or block, and you
        shouldn&apos;t be pushed against the cantle. In a western saddle, you want about three fingers between the front
        of your thigh and the swell, and about four fingers between the back of your seat and the cantle. No room means
        it&apos;s too small; a full hand means it&apos;s too big.
      </P>
      <P>
        Two things throw the chart off. A deep dressage seat rides small, so plenty of riders who are a 17&quot; in a
        close contact saddle are a 17.5&quot; in dressage. And a western saddle with a steep, undercut swell can feel
        tighter than a slick fork with the same number on it.
      </P>

      <H2 id="seat">How to measure the seat</H2>
      <H3>English</H3>
      <SeatDiagram />
      <P>
        Find the nailhead (or screw) on the side of the pommel, just below where the seat starts. Run a straight tape
        from it to the center of the cantle&apos;s back edge. Don&apos;t let the tape sag into the seat, and don&apos;t
        start from the front edge of the leather, which is the most common way people end up a size off. Measure both
        sides: the two nailheads aren&apos;t always level, and the readings can differ by a quarter inch. Round to the
        nearest half inch.
      </P>
      <H3>Western</H3>
      <P>
        Measure from the back of the swell, where it meets the seat, to the top of the cantle just in front of the
        binding. Most adult western seats are 14&quot; to 17&quot;. Because swells are built so differently, two
        16&quot; saddles can ride a half size apart, which is why the sit test above matters more here.
      </P>

      <H2 id="tree">How to measure the tree</H2>
      <P>
        The tree width is the shape of the saddle where it sits over your horse&apos;s withers and shoulders. Too
        narrow and it pinches; too wide and it sits down on the withers and rocks.
      </P>
      <H3>English: check the stamp, then measure anyway</H3>
      <P>
        Lift the flap and look on the skirt near the stirrup bar, on the panel, or on a small plate. Most saddles are
        stamped with a seat size and a tree width: a letter (N, MN, M, MW, W, XW), a number in centimeters, or a gullet
        plate color on saddles with a changeable gullet.
      </P>
      <P>
        Here&apos;s the catch: those labels don&apos;t translate between brands. One maker&apos;s medium is another
        maker&apos;s medium-wide, and a 31 cm tree from one company can fit differently from a 31 cm tree from another,
        because they measure at different points and shape the tree differently. So measure it yourself too.
      </P>
      <TreeDiagram />
      <P>
        Under the front of the panel you&apos;ll feel the tree points, two stiff bars running down from the pommel.
        Measure straight across between their tips, in centimeters. Write it down along with the brand and the stamp.
        That combination is what a saddle fitter needs.
      </P>
      <H3>Western: gullet width and bars</H3>
      <P>
        Measure straight across the gullet, between the bars, at about the height of the front conchos. Then look for
        the bar stamp. The classic reference widths are about 5¾&quot; for regular quarter horse bars, 6&quot; for semi
        quarter horse, 6¼&quot; to 6½&quot; for full quarter horse, 6¾&quot; to 7&quot; for extra wide, and 6¼&quot; to
        6¾&quot; for Arabian bars, which are also flatter front to back. Makers don&apos;t all measure in the same spot,
        so trust your tape and the stamp over any one chart.
      </P>

      <H2 id="horse">How to measure your horse</H2>
      <P>
        You need two things: the shape of the withers, and how much back you have to work with.
      </P>
      <P>
        For the shape, buy a flexible curve from an art supply store (a length of soft wire works too). Find the back
        edge of the shoulder blade, go about three fingers behind it, and mold the curve over the withers there. Lift it
        off carefully, trace it onto cardboard, and write the date on it. Hold that tracing up to the front of any
        saddle you&apos;re considering. Do it again every few months, because backs change with fitness, age and
        weight.
      </P>
      <P>
        For the length, find the last rib, follow it up to the spine, and mark the spot with chalk. That&apos;s the end
        of the part of the back built to carry weight. The saddle panels shouldn&apos;t go past it. Short-backed horses,
        including a lot of Arabians, Iberian breeds and modern warmbloods, often need a shorter saddle than the
        rider&apos;s seat size would suggest. That&apos;s one of the most common reasons a saddle that fits the rider
        doesn&apos;t fit the horse.
      </P>

      <H2 id="flap">Flap length</H2>
      <FlapDiagram />
      <P>
        Measure from the stirrup bar to the bottom of the flap. Then look at the angle: jumping saddles are cut forward,
        dressage flaps hang long and straight. If your knee sits off the front of the flap at your jumping length, you
        need a more forward flap, not a bigger seat. Brands also use their own flap codes (2A, 3L, +2 and so on), and
        those go on the stamp next to the seat size.
      </P>

      <H2 id="other-types">Dressage, Australian and adjustable saddles</H2>
      <P>
        Dressage saddles measure the same way as any English saddle; just remember the deeper seat. Australian stock
        saddles are generally measured like English saddles, pommel to the center of the cantle. On saddles with an
        adjustable tree or interchangeable gullet plates, note the width it&apos;s set to now and which plates come
        with it, since that changes who it can fit.
      </P>

      <H2 id="selling">If you&apos;re selling: what to put in your listing</H2>
      <P>
        Buyers filter by seat size and tree width first, and most will scroll past a listing without them. Photograph
        the stamp even if you&apos;ve typed it out; a clear photo of the stamp is the thing buyers trust most. If
        there&apos;s a serial number, the maker can often tell you the year and original specs from it. If you
        can&apos;t find a year, say so rather than guess.
      </P>
      <P>
        Mention whether the panels are wool flocked (firm with a little give, and a saddler can reflock them), foam or
        air, and whether the knee or thigh blocks are fixed or adjustable. Then add photos: both sides, the stamp, the
        seat from above, the front looking into the gullet, the panels and channel underneath, and close-ups of any
        wear. Showing the scuffs makes buyers trust the rest of your photos.
      </P>
      <P>A complete listing reads something like this:</P>
      <Callout>
        <span className="block font-mono text-[15px] leading-7">
          17.5&quot; close contact, brand and model
          <br />
          Tree: medium, 31 cm point to point (stamped and measured)
          <br />
          Flap: forward, 16.5&quot; from the stirrup bar
          <br />
          Panels: wool flocked, knee blocks
          <br />
          Serial number on the stamp (photo), year unknown
          <br />
          Condition: clean and supple, light wear on the flaps (photos)
        </span>
      </Callout>
    </>
  );
}

function Conclusion() {
  return (
    <>
      <H2 id="next">Next step</H2>
      <P>
        Every saddle on SaddleUp lists its seat size and tree width, so you can shop by fit instead of by photo, and
        every purchase comes with a 5-day inspection window to try it on your horse. <A href="/saddles">Browse used
        saddles</A> or <A href="/match">match a saddle to your horse</A>.
      </P>
      <P>
        Selling? Listing is free during our beta, and the {SELLER_FEE_PERCENT}% fee only applies if it sells.
      </P>
      <CTA href={SELL}>List your saddle on SaddleUp →</CTA>
    </>
  );
}

const guide: Guide = {
  slug: 'how-to-measure-a-saddle',
  title: 'How to Measure a Saddle: Seat Size, Tree Width and What Size You Need',
  metaTitle: 'How to Measure a Saddle: Seat Size, Tree Width & Size Chart',
  description:
    'Measure an English or western saddle’s seat size, tree and gullet width, with diagrams, a saddle size chart, a seat size calculator and how to measure your horse.',
  summary:
    'Seat size is about you: measure from the nailhead beside the pommel to the center of the cantle (western: back of the swell to the top of the cantle). Tree width is about your horse: measure across the tree points under the flap, and trace your horse’s withers to compare.',
  published: '2026-11-09',
  updated: '2026-12-14',
  readMinutes: 8,
  faqs,
  sources: [],
  note: 'Measurements describe the saddle, not the fit on a particular horse. Brands size trees differently; a qualified saddle fitter can confirm fit.',
  Body,
  Conclusion
};

export default guide;
