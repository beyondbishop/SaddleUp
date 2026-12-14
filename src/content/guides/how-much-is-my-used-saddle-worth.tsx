import { SELLER_FEE_CAP_DOLLARS, SELLER_FEE_PERCENT } from '@/lib/fees';
import { A, Callout, CTA, H2, H3, OL, P, UL } from '@/components/guides/Prose';
import type { Guide } from './types';

const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
/** SaddleUp's fee on a sale, using the same rule as checkout (percent, capped). */
const fee = (price: number) => Math.min(Math.round((price * SELLER_FEE_PERCENT) / 100), SELLER_FEE_CAP_DOLLARS);

const SELL = '/dashboard';
const EX = 3000;

const faqs: Guide['faqs'] = [
  {
    q: 'How much should I sell my used saddle for?',
    a: 'Find completed sales of the same brand and model, then adjust for age, seat size and condition. As a rough guide, a premium saddle is worth about half its new price at five years old, and the popular 17" and 17.5" seats sell for more than small or very large ones.'
  },
  {
    q: 'How much does a used Devoucoux saddle cost?',
    a: 'On TackTack, used Devoucoux saddles have a median sale price of about $2,690, with the middle half selling between $1,900 and $3,250. Newer lines such as the Biarritz S, Biarritz Lab and Chiberta Lab sell for about $3,200 to $3,300; an original Biarritz for about $1,800.'
  },
  {
    q: 'How much is a used CWD saddle worth?',
    a: 'Used CWD saddles have a median sale price of about $2,795 on TackTack, with the middle half selling between $2,200 and $3,400. The Mademoiselle sells highest (about $3,700); the SE01 and SE02 sell for about $2,500 to $2,550.'
  },
  {
    q: 'How fast do English saddles depreciate?',
    a: 'Yes, and fastest early. Asking prices for used French saddles suggest they lose about half their value in the first five years, then only about $200 a year after that.'
  },
  {
    q: 'Is a saddle worth more if it has been professionally maintained?',
    a: 'Professional maintenance can help preserve a saddle’s condition and buyer appeal. Keep documentation of significant repairs, inspections, or adjustments when available.'
  },
  {
    q: 'How can I find out what year my saddle was made?',
    a: 'Check the manufacturer’s stamp or serial number, typically located beneath a flap. Contact the manufacturer or an authorized representative if the date cannot be confidently identified.'
  },
  {
    q: 'Where can I sell my used saddle?',
    a: 'Options include local tack shops, equestrian Facebook groups, eBay, consignment businesses, and specialized marketplaces such as SaddleUp. Compare fees, buyer reach, convenience, and transaction policies before selecting a platform.'
  }
];

const CONDITIONS: [string, string][] = [
  ['Excellent', 'Minimal visible wear, clean leather, well-maintained, no known structural concerns'],
  ['Very good', 'Normal signs of use, sound leather and stitching, no significant damage'],
  ['Good', 'Noticeable cosmetic wear, fully functional, may benefit from routine maintenance'],
  ['Fair', 'Significant wear or repairs needed; value depends on professional assessment']
];

function Table({ head, rows, note }: { head: string[]; rows: (string | number)[][]; note?: string }) {
  return (
    <div className="overflow-x-auto my-6">
      <table className="w-full text-[15.5px] border-collapse">
        <thead>
          <tr className="border-b-2 border-saddle-line text-left text-saddle-ink">
            {head.map((h, i) => (
              <th key={h} className={`py-2.5 pr-4 font-semibold ${i > 0 && typeof rows[0][i] === 'number' ? 'text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-saddle-body">
          {rows.map((r) => (
            <tr key={String(r[0])} className="border-b border-saddle-line align-top">
              {r.map((c, i) =>
                typeof c === 'number' ? (
                  <td key={i} className="py-2.5 pr-4 text-right tabular-nums">{usd(c)}</td>
                ) : (
                  <td key={i} className={`py-2.5 pr-4 ${i === 0 ? 'font-medium text-saddle-ink whitespace-nowrap' : ''}`}>{c}</td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="text-sm italic text-saddle-muted mt-2">{note}</p>}
    </div>
  );
}

function Body() {
  return (
    <>
      <P>
        If you&apos;ve ever tried to sell a used saddle, you&apos;ve probably asked yourself one frustrating question:{' '}
        <strong>how much is my saddle actually worth?</strong>
      </P>
      <P>
        You may have spent $5,000 or more on a beautiful English saddle, carefully maintained it, and ridden in it for
        only a few seasons. Now it no longer fits your horse, and you&apos;re discovering that figuring out its resale
        value isn&apos;t as straightforward as you expected.
      </P>
      <P>
        Should you ask $3,500? Would $2,500 sell faster? Is a consignment shop&apos;s offer a fair reflection of its
        value? The answer depends on several factors, including the brand, age, condition, model, fit specifications, and
        current buyer demand.
      </P>
      <P>
        This guide will help you understand how used English saddles are valued, how to research comparable sales, and
        how to price your saddle competitively without leaving unnecessary money on the table.
      </P>

      <H2 id="what-is-it-worth">What used saddles actually sell for, by brand</H2>
      <P>
        The best public record of used saddle prices we know of is TackTack, a marketplace that publishes the price of
        every saddle sold on it since 2021. Across more than 4,300 sales, the median used saddle sold for $1,600. Here is
        what the most traded brands go for:
      </P>
      <Table
        head={['Brand', 'Median sale', 'Middle half of sales', 'Sales']}
        rows={[
          ['Voltaire Design', 3250, '$2,700–$3,950', '263'],
          ['CWD', 2795, '$2,200–$3,400', '735'],
          ['Devoucoux', 2690, '$1,900–$3,250', '310'],
          ['Antares', 2500, '$1,900–$3,000', '348'],
          ['Butet', 2500, '$1,700–$3,350', '221'],
          ['Custom Saddlery', 2000, '$1,200–$2,700', '44'],
          ['Amerigo', 1900, '$1,350–$3,000', '39'],
          ['Schleese', 1750, '$1,200–$2,500', '38'],
          ['Prestige', 1650, '$950–$2,500', '81'],
          ['Bruno Delgrange', 1650, '$1,000–$2,100', '56'],
          ['County', 1600, '$1,000–$2,100', '82'],
          ['Stubben', 1500, '$600–$2,395', '148'],
          ['Albion', 1100, '$675–$1,500', '34'],
          ['Bates', 1000, '$800–$1,350', '122'],
          ['Pessoa', 950, '$700–$1,295', '187'],
          ['M. Toulouse', 850, '$650–$1,100', '97'],
          ['Collegiate', 550, '$350–$750', '140'],
          ['Henri de Rivel', 550, '$400–$750', '127'],
          ['Wintec', 400, '$250–$560', '85']
        ]}
        note="Completed TackTack sales, 2021 to December 2026. The price is the listed price when the saddle sold; the final negotiated amount can differ."
      />
      <P>
        Two things jump out. First, the French brands sit in their own tier, roughly $2,500 to $3,250, and the gap
        between them is smaller than their reputations suggest. Second, the price range inside each brand is wide. A
        CWD can sell for $2,200 or $3,400 depending on model, age, size and condition, so the brand alone gets you to
        a range, not a price.
      </P>

      <H2 id="five-steps">How to determine your saddle&apos;s resale value in five steps</H2>
      <H3>Step 1: Identify the exact brand and model</H3>
      <P>Start by confirming the manufacturer and model. Well-known English saddle brands include:</P>
      <UL>
        <li>Devoucoux</li>
        <li>CWD</li>
        <li>Antares</li>
        <li>Pessoa</li>
        <li>Butet</li>
        <li>Voltaire Design</li>
        <li>Prestige</li>
        <li>Stubben</li>
        <li>Custom Saddlery</li>
        <li>County Saddlery</li>
        <li>Bruno Delgrange</li>
      </UL>
      <P>
        Within each brand, individual models can have different resale values. For example, two Devoucoux saddles of the
        same age may command different prices because one is a jumping saddle with a particular flap configuration while
        the other is designed for a different purpose.
      </P>
      <P>The more accurately you identify your saddle, the easier it becomes to find meaningful comparisons.</P>

      <H3>Step 2: Find the serial number</H3>
      <P>
        Many English saddle manufacturers include identifying information stamped beneath the flap. Depending on the
        brand, the stamp may reveal:
      </P>
      <UL>
        <li>Year of manufacture</li>
        <li>Model</li>
        <li>Seat size</li>
        <li>Flap length or position</li>
        <li>Manufacturer-specific fitting information</li>
      </UL>
      <P>
        Serial-number formats vary by manufacturer and may change over time. If you cannot interpret your saddle&apos;s
        stamp, contact the manufacturer or an authorized dealer.
      </P>
      <Callout>
        <strong>Seller tip:</strong> Include a clear photograph of the manufacturer&apos;s stamp in your listing. Buyers
        frequently request this information when researching used saddles.
      </Callout>

      <H3>Step 3: Evaluate the saddle&apos;s condition</H3>
      <P>Condition plays a significant role in resale value. Consider the following categories:</P>
      <Table head={['Condition', 'Description']} rows={CONDITIONS} />
      <P>
        Saddles with suspected tree damage or other structural concerns should be evaluated by a qualified professional
        before being offered for riding use. Cosmetic imperfections may reduce a saddle&apos;s appeal, while structural
        problems can significantly affect its safety and value.
      </P>
      <P>Be transparent about any damage, repairs, replaced billets, or panel modifications.</P>

      <H3>Step 4: Research comparable saddles</H3>
      <P>
        One of the best ways to estimate your saddle&apos;s value is to examine{' '}
        <A href="/saddles">similar saddles currently listed for sale</A>. Search using specific combinations of:
      </P>
      <UL>
        <li>Brand</li>
        <li>Model</li>
        <li>Year</li>
        <li>Seat size</li>
        <li>Flap configuration</li>
        <li>Tree or fitting specifications</li>
        <li>Condition</li>
      </UL>
      <P>
        For example, searching for a &quot;2021 Devoucoux Chiberta 18-inch jumping saddle&quot; will generally produce
        more useful comparisons than searching for &quot;used Devoucoux saddle.&quot;
      </P>
      <P>
        Look at several sources, including specialized equestrian marketplaces, established saddle resellers, and
        completed eBay sales when available.
      </P>
      <Callout>
        <strong>Important:</strong> A saddle advertised for $3,500 has an asking price of $3,500. That doesn&apos;t
        establish what someone will ultimately pay. Completed sales provide stronger evidence of market value when the
        saddles are genuinely comparable.
      </Callout>

      <H3>Step 5: Calculate your actual payout</H3>
      <P>
        The selling price is only part of the equation. The amount you receive also depends on selling fees, shipping
        expenses, and other transaction costs. Consider a saddle that sells for {usd(EX)}.
      </P>
      <Table
        head={['Selling fee', 'Total fees', 'Seller receives']}
        rows={[5, 15, 20, 30, 40].map((pct) => {
          const f = Math.round((EX * pct) / 100);
          return [`${pct}%`, f, EX - f];
        })}
        note="Illustrative examples excluding shipping and additional charges."
      />
      <P>
        A lower selling fee can meaningfully increase the amount you retain. For example, <A href="/">SaddleUp</A>{' '}
        currently offers a {SELLER_FEE_PERCENT}% total selling fee during its beta period, including payment processing
        and capped at {usd(SELLER_FEE_CAP_DOLLARS)} per sale. That means a seller receiving {usd(EX)} for a saddle would
        retain approximately {usd(EX - fee(EX))} before any additional applicable expenses.
      </P>

      <H2 id="depreciation">How fast do saddles lose value?</H2>
      <P>
        A new French jumping saddle costs about $7,000 to $8,500 today. In September 2026, rider and writer Orchid
        Bertelsen priced 303 used French saddles that were listed with a model year at four big US consignment shops.
        These are asking prices, not sale prices, but the shape of the curve is the useful part:
      </P>
      <Table
        head={['Saddle age', 'Median asking price']}
        rows={[
          ['About 2 years', 4250],
          ['About 5 years', 3675],
          ['About 7 years', 2925],
          ['9 to 12 years', 2300],
          ['13 years or more', 1500]
        ]}
        note="Asking prices at Highline Tack, Aiken Tack Exchange, Farm House Tack and Olson’s, September 2026. Ponies and demos excluded."
      />
      <P>
        Put simply, a premium saddle loses about half its value in the first five years, and most of that drop comes
        early: a two-year-old saddle already asks little more than half its new price. After that it slows right down: the next seven years take only about another $1,400, or around $200 a
        year. A three- to five-year-old CWD, Devoucoux or Butet asks about 50% to 55% of what it cost new.
      </P>
      <P>
        What that means for you: if you&apos;re buying, a saddle in the five- to ten-year range is where your money goes
        furthest, because the steep part of the curve is already behind it. If you&apos;re selling a newer saddle,
        don&apos;t expect much more than half of what you paid, even if it barely looks used.
      </P>
      <H3>Does any brand hold its value better?</H3>
      <P>
        Less than you&apos;d think. At six to eight years old, CWD, Devoucoux and Antares all ask about the same: $2,800
        to $2,850. Voltaire and Butet ask a few hundred dollars more when they&apos;re young, but that premium is gone by
        about year six. On completed sales, Voltaire has the highest median of the big French brands, and TackTack
        singles out its Palm Beach and Blue Wing models as holding value well.
      </P>
      <P>
        Prices have also been steady. CWD&apos;s median sale has stayed between $2,500 and $3,000 every year since 2021,
        and Antares between $2,500 and $2,800.
      </P>

      <H2 id="models">Which models hold their value?</H2>
      <P>
        Inside a brand, the model matters more than most sellers expect. These are median sale prices for models with at
        least eight sales on TackTack. Newer model lines tend to be younger saddles, so part of each gap is age, but the
        spread is still big enough to change how you price.
      </P>
      <H3>CWD</H3>
      <Table
        head={['Model', 'Median sale', 'Sales']}
        rows={[
          ['Mademoiselle', 3700, '77'],
          ['SE25', 3400, '11'],
          ['SE03', 2900, '83'],
          ['2GS', 2900, '68'],
          ['SE02', 2550, '154'],
          ['SE01', 2500, '97'],
          ['SE19', 2200, '11'],
          ['2G', 2000, '12']
        ]}
      />
      <H3>Devoucoux</H3>
      <Table
        head={['Model', 'Median sale', 'Sales']}
        rows={[
          ['Chiberta Lab', 3295, '18'],
          ['Biarritz S', 3200, '33'],
          ['Biarritz Lab', 3200, '28'],
          ['Chiberta O', 2990, '19'],
          ['Biarritz O', 2900, '42'],
          ['Oldara', 2100, '21'],
          ['Socoa', 1900, '10'],
          ['Biarritz (original)', 1795, '29']
        ]}
      />
      <H3>Antares</H3>
      <Table
        head={['Model', 'Median sale', 'Sales']}
        rows={[
          ['Evolution', 3000, '44'],
          ['Contact', 3000, '37'],
          ['Connexion', 2950, '50'],
          ['Comfort', 2650, '19'],
          ['Classique', 2400, '9']
        ]}
        note="Completed TackTack sales, 2021 to December 2026, models as stamped and reported by sellers."
      />
      <P>
        The pattern: the current, in-demand lines (CWD Mademoiselle, Devoucoux&apos;s Lab and S versions, Antares
        Evolution and Contact) sell for $3,000 and up, while older or plainer versions of the same brand sell for $1,800
        to $2,200. An original Devoucoux Biarritz sells for about $1,400 less than a Biarritz S.
      </P>
      <H3>Are rare models worth more?</H3>
      <P>
        Not usually. The saddles that hold value are the popular ones, because that&apos;s where the buyers are. Rarity
        only helps when it&apos;s a model people are actively hunting for. An unusual configuration more often means a
        smaller pool of buyers and a longer wait.
      </P>
      <P>
        Seat size works the same way. For CWD, 17&quot; and 17.5&quot; seats make up most sales and sell for about $2,800,
        while 16&quot; seats sell for about $2,200. Very small and very large seats take longer to sell, so price them a
        little more sharply.
      </P>
      <H3>Where you sell changes the number</H3>
      <P>
        Consignment shops ask about $700 to $1,200 more than the same brands actually sell for on TackTack, and then
        take their commission from the sale. When you compare prices, compare sold prices to sold prices.
      </P>

      <H2 id="wool-flocking">Does wool flocking increase a saddle&apos;s resale value?</H2>
      <P>
        Some buyers specifically search for wool-flocked saddles because the panels can be adjusted by a qualified saddle
        fitter. Other buyers prefer the feel or design characteristics of foam panels. Neither construction automatically
        makes a saddle more valuable.
      </P>
      <P>
        What matters is whether the saddle&apos;s design suits the intended horse and rider, along with the model&apos;s
        condition and demand. If your saddle has wool flocking, foam panels, or a specialized adjustable system, include
        that information in your listing. If the panels have been modified, disclose those adjustments as well.
      </P>

      <H2 id="negotiation">Should you price your saddle higher to leave room for negotiation?</H2>
      <P>
        Many sellers add a little flexibility to their asking price to accommodate offers. That approach can work,
        provided the initial price remains competitive. If comparable saddles are selling near $2,500, advertising yours
        for $4,000 could discourage serious buyers.
      </P>
      <P>A more effective strategy is to establish a realistic market range and select an asking price based on:</P>
      <OL>
        <li>The saddle&apos;s condition.</li>
        <li>Comparable completed sales.</li>
        <li>How quickly you want to sell.</li>
        <li>Your minimum acceptable payout.</li>
        <li>The fees associated with your chosen marketplace.</li>
      </OL>
      <P>
        An accurately priced saddle with clear photographs and complete specifications gives buyers more confidence.
      </P>

      <H2 id="not-selling">Why isn&apos;t my used saddle selling?</H2>
      <P>
        If your saddle has been listed for several weeks without serious inquiries, examine the following possibilities.
      </P>
      <H3>Your asking price is too high</H3>
      <P>
        Compare your saddle against similar listings and recent sales. Pay attention to differences in age, condition,
        and specifications.
      </P>
      <H3>Your photographs don&apos;t show enough detail</H3>
      <P>
        Buyers often want to see the underside, billets, panels, seat, flap markings, and signs of wear. Poor photographs
        may cause otherwise interested buyers to keep searching.
      </P>
      <H3>Your listing lacks important specifications</H3>
      <P>
        A description such as &quot;Beautiful 17-inch jumping saddle&quot; leaves numerous unanswered questions. Add the
        brand, model, year, flap measurements, fitting information, condition, and any relevant modifications.
      </P>
      <H3>Your saddle isn&apos;t reaching the right audience</H3>
      <P>
        A specialized saddle may need exposure beyond your local barn or social media community. Listing on a searchable
        equestrian marketplace can help more potential buyers discover it.
      </P>
      <H3>Your saddle has unusual fit characteristics</H3>
      <P>
        Some configurations appeal to a smaller group of riders and horses. Selling these saddles may require more time,
        detailed specifications, and patience.
      </P>

      <H2 id="private-or-consignment">Should you sell your saddle privately or through consignment?</H2>
      <P>
        Both options have advantages. A consignment shop may photograph, advertise, store, and manage the sale for you.
        Depending on the service, it may also provide fitting assistance or handle trials. In return, the business
        receives a commission.
      </P>
      <P>
        Selling through an online marketplace allows you to manage your listing and retain more control over pricing. The
        important comparison is your expected net payout. For example, imagine two selling scenarios:
      </P>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
        {[
          ['Scenario A: Consignment', 'Commission: 30%', EX - Math.round(EX * 0.3)],
          ['Scenario B: SaddleUp', `Beta selling fee: ${SELLER_FEE_PERCENT}%`, EX - fee(EX)]
        ].map(([title, feeLine, net]) => (
          <div key={title as string} className="rounded-[3px] border border-saddle-line bg-saddle-paper px-5 py-4 text-[16px] text-saddle-body">
            <div className="font-serif text-[19px] text-saddle-ink mb-2">{title}</div>
            <div>Sale price: {usd(EX)}</div>
            <div>{feeLine}</div>
            <div className="font-semibold text-saddle-ink mt-1">Seller receives: {usd(net as number)}</div>
          </div>
        ))}
      </div>
      <P>
        Both calculations exclude additional expenses. In this example, the marketplace seller retains{' '}
        <strong>{usd(Math.round(EX * 0.3) - fee(EX))} more</strong>.
      </P>
      <P>
        The value of consignment services depends on how much time and effort they save you and whether they help achieve
        a better selling price. For a full comparison of your options, see{' '}
        <A href="/guides/where-to-sell-used-saddle-online">where to sell a used saddle online</A>.
      </P>
    </>
  );
}

function Conclusion() {
  return (
    <>
      <H2 id="ready-to-sell">Ready to sell your used saddle?</H2>
      <P>
        Your saddle represents a meaningful investment. Whether you&apos;ve upgraded, changed horses, or discovered that
        the fit is no longer right, selling it can help fund your next purchase.
      </P>
      <P>
        The first step is understanding its market value. Take the time to identify your saddle, research comparable
        sales, photograph it accurately, and establish a realistic asking price. Then choose a selling platform that
        supports your goals.
      </P>
      <P>
        SaddleUp was <A href="/about">created by riders</A> who understand the frustration of trying to resell a quality
        saddle while preserving as much of its value as possible. With a simplified listing process, public search
        visibility, and a {SELLER_FEE_PERCENT}% total beta selling fee, SaddleUp gives saddle owners another way to reach
        potential buyers.
      </P>
      <Callout>
        <strong>Your saddle may be exactly what another rider is looking for.</strong>
      </Callout>
      <CTA href={SELL}>List your saddle on SaddleUp →</CTA>
    </>
  );
}

const guide: Guide = {
  slug: 'how-much-is-my-used-saddle-worth',
  title: 'How Much Is My Used Saddle Worth? A Complete Guide to Pricing English Saddles in 2027',
  metaTitle: 'What’s My Used Saddle Worth? How to Price It (2027 Guide)',
  description:
    'What used saddles really sell for: median sale prices for CWD, Devoucoux, Antares, Voltaire and more, how fast saddles lose value by age, and which models hold their price.',
  summary:
    'Premium French saddles sell used for a median of about $2,500 to $3,250, lose about half their value in the first five years, then only about $200 a year. Newer, popular models (CWD Mademoiselle, Devoucoux Lab and S versions, Antares Evolution) hold their price best.',
  published: '2026-11-08',
  updated: '2026-12-14',
  readMinutes: 12,
  faqs,
  sources: [
    ['TackTack: Used saddle prices by brand', 'https://tacktackroom.com/saddle-prices'],
    ['TackTack: Used CWD saddle prices', 'https://tacktackroom.com/saddle-prices/cwd'],
    ['TackTack: Used Devoucoux saddle prices', 'https://tacktackroom.com/saddle-prices/devoucoux'],
    ['TackTack: Used Antares saddle prices', 'https://tacktackroom.com/saddle-prices/antares'],
    ['Orchid Bertelsen: Used French Saddle Prices', 'https://orchid.substack.com/p/used-french-saddle-prices']
  ],
  note: 'Sale prices are TackTack’s published completed sales (listed price at the time of sale); the age curve uses asking prices from Orchid Bertelsen’s September 2026 survey. Neither is SaddleUp data. The fee table is an illustration. Fees are subject to change.',
  Body,
  Conclusion
};

export default guide;
