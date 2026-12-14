import { H2, H3, P, UL } from '@/components/guides/Prose';

/**
 * Hand-written content for the busiest brand pages (/brands/<slug>): what used saddles of that
 * brand sell for, which models hold value, and how to read the stamp. Prices are TackTack's
 * published completed sales (credited by name, not linked), checked December 2026; the age curve
 * is Orchid Bertelsen's September 2026 survey of consignment asking prices. Refresh the numbers
 * every few months.
 */
export type BrandContent = {
  metaTitle: string;
  metaDescription: string;
  intro: string;
  faqs: { q: string; a: string }[];
  Body: () => JSX.Element;
};

const usd = (n: number) => `$${n.toLocaleString('en-US')}`;

function PriceTable({ rows, first = 'Model' }: { rows: [string, number, string][]; first?: string }) {
  return (
    <div className="overflow-x-auto my-5">
      <table className="w-full text-[15px] border-collapse">
        <thead>
          <tr className="border-b-2 border-saddle-line text-left text-saddle-ink">
            <th className="py-2 pr-4 font-semibold">{first}</th>
            <th className="py-2 pr-4 font-semibold text-right">Median sale</th>
            <th className="py-2 font-semibold text-right">Sales</th>
          </tr>
        </thead>
        <tbody className="text-saddle-body">
          {rows.map(([m, price, n]) => (
            <tr key={m} className="border-b border-saddle-line">
              <td className="py-2 pr-4 font-medium text-saddle-ink">{m}</td>
              <td className="py-2 pr-4 text-right tabular-nums">{usd(price)}</td>
              <td className="py-2 text-right tabular-nums">{n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Stamp({ code, parts }: { code: string; parts: [string, string][] }) {
  return (
    <div className="my-5 rounded border border-saddle-line bg-saddle-paper p-4">
      <p className="font-mono text-lg text-saddle-ink mb-3">{code}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[15px]">
        {parts.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-mono font-semibold text-saddle-brown">{k}</dt>
            <dd className="text-saddle-body">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const SOURCE_NOTE =
  'Sale prices are completed sales published by the TackTack marketplace (2021 to December 2026, listed price at the time of sale). They are not SaddleUp sales.';

function SourceNote() {
  return <p className="text-sm italic text-saddle-muted mt-6">{SOURCE_NOTE}</p>;
}

function ShoppingTips({ brand }: { brand: string }) {
  return (
    <>
      <H2 id="buying">Before you buy a used {brand}</H2>
      <UL>
        <li>Ask for a clear photo of the stamp under the flap. It tells you the model, year and flap far more reliably than a description.</li>
        <li>Measure the seat and the tree points yourself, or ask the seller to. The stamp doesn&apos;t always tell you the tree width.</li>
        <li>Check the price against the model, not just the brand. Within one brand, models sell more than $1,000 apart.</li>
        <li>Have a fitter check it on your horse before you commit. Every SaddleUp purchase has a 5-day inspection window for exactly that.</li>
      </UL>
    </>
  );
}

const cwd: BrandContent = {
  metaTitle: 'Used CWD Saddles for Sale: Prices, Models & How to Read the Stamp',
  metaDescription:
    'Used CWD saddles for sale, with what they really sell for: about $2,800 median, $3,700 for a Mademoiselle. Plus how to read a CWD stamp and find the year.',
  intro:
    'CWD is the most traded used French saddle, with a median sale price of about $2,800. Below are the saddles for sale now, what each model sells for, and how to read a CWD stamp.',
  faqs: [
    {
      q: 'How much is a used CWD saddle worth?',
      a: 'Across 735 completed sales on TackTack, used CWD saddles sold for a median of $2,795, and the middle half sold between $2,200 and $3,400. The model, age and seat size move the price most.'
    },
    {
      q: 'Which CWD model holds its value best?',
      a: 'The Mademoiselle sells highest, at a median of about $3,700, followed by the SE25 (about $3,400) and the SE03 and 2GS (about $2,900). The SE01 and SE02, the most common models, sell for about $2,500 to $2,550.'
    },
    {
      q: 'How do I tell what year my CWD saddle was made?',
      a: 'Look at the stamp under the flap. On a stamp like "SE01 16 TC 1L PL 06 4223", the 06 means 2006 and 4223 is the saddle’s own reference number. If you see two serial numbers, the saddle has often been refurbished by CWD; ask the seller what was done.'
    },
    {
      q: 'Do CWD saddles run small?',
      a: 'Dealers note that CWD seat sizes can run a little small, so measure the seat yourself and sit in it before you buy.'
    }
  ],
  Body: function CwdBody() {
    return (
      <>
        <H2 id="prices">What a used CWD sells for</H2>
        <P>
          CWD has the most resale data of any brand: 735 completed sales on TackTack since 2021, with a median of $2,795.
          The middle half sold between $2,200 and $3,400. The model is the biggest swing factor:
        </P>
        <PriceTable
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
        <P>
          Seat size matters too. The 17&quot; and 17.5&quot; seats are most of the market and sell for about $2,800; a
          16&quot; sells for about $2,200. Prices have been steady: the median sale has stayed between $2,500 and $3,000
          every year since 2021.
        </P>
        <P>
          Age is the other big factor. Across used French saddles, a three- to five-year-old CWD asks about half of what it
          cost new, and by six to eight years old, CWDs ask about $2,800, the same as Devoucoux and Antares of that age.
        </P>

        <H2 id="stamp">How to read a CWD stamp</H2>
        <P>Lift the flap and look for a stamp like this one:</P>
        <Stamp
          code="SE01 16 TC 1L PL 06 4223"
          parts={[
            ['SE01', 'Model'],
            ['16', 'Seat size in inches'],
            ['TC', 'Seat depth: TC is flat, TR is half-deep, XTR is deep'],
            ['1L', 'Flap: the number is the length (0 is shortest, 5 longest); C is more forward, L is longer and straighter'],
            ['PL', 'Panel and twist details; CWD can tell you exactly what yours means'],
            ['06', 'Year made (2006)'],
            ['4223', 'The saddle’s own reference number']
          ]}
        />
        <H3>Two serial numbers?</H3>
        <P>
          A second serial number often means CWD refurbished the saddle, which can be anything from new flaps to a new
          tree and panels. That isn&apos;t a bad thing, but ask the seller what was done and when.
        </P>
        <H3>Tree width</H3>
        <P>
          The stamp doesn&apos;t spell out the tree width in a way most riders can read. Measure point to point yourself,
          and send the full stamp to a CWD rep, who can look up the original specs.
        </P>

        <ShoppingTips brand="CWD" />
        <SourceNote />
      </>
    );
  }
};

const devoucoux: BrandContent = {
  metaTitle: 'Used Devoucoux Saddles for Sale: Prices, Models & Stamp Guide',
  metaDescription:
    'Used Devoucoux saddles for sale, with real sale prices by model (Biarritz, Chiberta, Oldara and more) and how to read a Devoucoux stamp and find the year.',
  intro:
    'Used Devoucoux saddles sell for a median of about $2,700, but the version of the model matters more than almost anything else. Below are the saddles for sale now, what each model sells for, and how to read the stamp.',
  faqs: [
    {
      q: 'How much is a used Devoucoux saddle worth?',
      a: 'Across 310 completed sales on TackTack, used Devoucoux saddles sold for a median of $2,690, and the middle half sold between $1,900 and $3,250.'
    },
    {
      q: 'Why do Biarritz saddles sell for such different prices?',
      a: 'There are several versions. The Biarritz S and Biarritz Lab sell for a median of about $3,200, the Biarritz O for about $2,900, and an original Biarritz for about $1,800. Check the exact version under the flap before you compare prices.'
    },
    {
      q: 'How do I tell what year my Devoucoux was made?',
      a: 'On a stamp like "18S42019888 002 2A D3D", the first two digits are the year, so 18 means 2018. The long number after it is the saddle’s own reference number.'
    },
    {
      q: 'Every Devoucoux says Biarritz on it. Is mine a Biarritz?',
      a: 'Not necessarily. Biarritz is the town in France where Devoucoux is based, and it appears on the brand stamp of every saddle. The model is stamped separately, under the flap.'
    }
  ],
  Body: function DevoucouxBody() {
    return (
      <>
        <H2 id="prices">What a used Devoucoux sells for</H2>
        <P>
          Across 310 completed sales on TackTack since 2021, used Devoucoux saddles sold for a median of $2,690. The middle
          half sold between $1,900 and $3,250. Here&apos;s how the models compare:
        </P>
        <PriceTable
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
        <P>
          The newer Lab and S versions sell for about $1,400 more than an original Biarritz. Some of that is age, since the
          newer lines are younger saddles, but it means &quot;Devoucoux Biarritz&quot; on its own isn&apos;t enough to price
          a saddle. The 17.5&quot; seat is the most traded size, with a median of about $2,750.
        </P>

        <H2 id="stamp">How to read a Devoucoux stamp</H2>
        <P>
          First, the gotcha: the word &quot;Biarritz&quot; on the main Devoucoux stamp is the town in France where the company
          is based. It&apos;s on every Devoucoux. The model is stamped separately, under the flap, along with a code like this:
        </P>
        <Stamp
          code="18S42019888 002 2A D3D"
          parts={[
            ['18', 'Year made (2018)'],
            ['S42019888', 'The saddle’s own reference number'],
            ['002', 'Seat size range: 001 is 16" to 16.5", 002 is 17" to 17.5", 003 is 18" to 18.5"'],
            ['2A', 'Flap: the number is the length (0 to 5); D is straight, A is forward, AA extra forward, B low forward'],
            ['D3D', 'Panel type: wider, symmetrical panels with more weight-bearing surface than the older design']
          ]}
        />
        <H3>Measure the seat yourself</H3>
        <P>
          Because the stamp gives a seat range (002 covers both 17&quot; and 17.5&quot;), it won&apos;t tell you which half
          size you have. Measure from the nailhead to the center of the cantle.
        </P>

        <ShoppingTips brand="Devoucoux" />
        <SourceNote />
      </>
    );
  }
};

const antares: BrandContent = {
  metaTitle: 'Used Antares Saddles for Sale: Prices, Models & Stamp Guide',
  metaDescription:
    'Used Antares saddles for sale, with real sale prices by model (Evolution, Contact, Connexion and more) and how to read an Antares stamp, year and seat width.',
  intro:
    'Used Antares saddles sell for a median of about $2,500, and the popular models hold their price well. Below are the saddles for sale now, what each model sells for, and how to read the stamp.',
  faqs: [
    {
      q: 'How much is a used Antares saddle worth?',
      a: 'Across 348 completed sales on TackTack, used Antares saddles sold for a median of $2,500, and the middle half sold between $1,900 and $3,000.'
    },
    {
      q: 'Which Antares model holds its value best?',
      a: 'The Evolution and Contact sell highest, at a median of about $3,000, with the Connexion close behind at about $2,950. The Comfort sells for about $2,650 and the Classique for about $2,400.'
    },
    {
      q: 'How do I tell what year my Antares was made?',
      a: 'On a stamp like "SC 4AAB 17 L 11 111", the two-digit number after the seat width is the year (11 means 2011), and the last number is the saddle’s number for that year.'
    },
    {
      q: 'Does the L on my Antares stamp mean a wide tree?',
      a: 'No. That letter is the seat width (E narrow, N standard, L wide, XL extra wide), not the tree. Measure the tree point to point, and ask Antares for the original tree spec using the full stamp.'
    }
  ],
  Body: function AntaresBody() {
    return (
      <>
        <H2 id="prices">What a used Antares sells for</H2>
        <P>
          Across 348 completed sales on TackTack since 2021, used Antares saddles sold for a median of $2,500. The middle
          half sold between $1,900 and $3,000. By model:
        </P>
        <PriceTable
          rows={[
            ['Evolution', 3000, '44'],
            ['Contact', 3000, '37'],
            ['Connexion', 2950, '50'],
            ['Comfort', 2650, '19'],
            ['Classique', 2400, '9']
          ]}
        />
        <P>
          Antares prices have held up: the median sale was $2,800 in 2026, the highest since 2021. The 17.5&quot; and 18&quot;
          seats sell for about $2,650, and the 16.5&quot; for about $2,400.
        </P>
        <P>
          One thing to know if you&apos;re shopping: a three- to five-year-old used Antares asks about $3,550 at
          consignment shops, which is the same as a brand-new Antares Signature. If you&apos;d pay that much, compare the
          two before you buy.
        </P>

        <H2 id="stamp">How to read an Antares stamp</H2>
        <Stamp
          code="SC 4AAB 17 L 11 111"
          parts={[
            ['SC', 'Seat depth: P is flat, SC is half-deep, C is deep'],
            ['4AAB', 'Flap: the number is the length (00 to 5, 2 is standard); N is standard, A slightly forward, AA forward, AAA very forward; AB and NB are specialty flaps'],
            ['17', 'Seat size in inches'],
            ['L', 'Seat width (not tree width): E narrow, N standard, L wide, XL extra wide'],
            ['11', 'Year made (2011)'],
            ['111', 'The saddle’s number for that year']
          ]}
        />
        <H3>Where&apos;s the tree width?</H3>
        <P>
          Often it isn&apos;t on the stamp, and the letter after the seat size is easy to mistake for it. Measure the tree
          points yourself and send the full stamp to Antares, who can look up the original specs.
        </P>

        <ShoppingTips brand="Antares" />
        <SourceNote />
      </>
    );
  }
};

const voltaire: BrandContent = {
  metaTitle: 'Used Voltaire Saddles for Sale: Prices, Models & Stamp Guide',
  metaDescription:
    'Used Voltaire Design saddles for sale, with real sale prices (the highest of the French brands), Palm Beach and Stuttgart values, and how to read a Voltaire stamp.',
  intro:
    'Voltaire Design has the highest used prices of the big French brands, with a median sale of about $3,250. Below are the saddles for sale now, what each model sells for, and how to read the stamp.',
  faqs: [
    {
      q: 'How much is a used Voltaire saddle worth?',
      a: 'Across 263 completed sales on TackTack, used Voltaire Design saddles sold for a median of $3,250, and the middle half sold between $2,700 and $3,950. That is the highest median of the major French brands.'
    },
    {
      q: 'Which Voltaire model holds its value best?',
      a: 'The Palm Beach and Stuttgart both sell for a median of about $3,500. The Lexington sells for about $3,100 and the Adelaide for about $2,600. The Palm Beach is by far the most traded Voltaire, with 128 sales.'
    },
    {
      q: 'How do I tell what year my Voltaire was made?',
      a: 'On a stamp like "462 15 17 3AA M/M 15", the first number (462) is the saddle’s reference number and the second (15) is the year, 2015. Voltaire puts the reference number before the year, the opposite of CWD.'
    },
    {
      q: 'What does M/M mean on a Voltaire stamp?',
      a: 'M/M is a medium tree. Codes like PRO refer to Voltaire’s Pro panels, and letter-number codes such as B10 or D10 usually note panel adjustments. A Voltaire rep can confirm the original specs from the stamp.'
    }
  ],
  Body: function VoltaireBody() {
    return (
      <>
        <H2 id="prices">What a used Voltaire sells for</H2>
        <P>
          Across 263 completed sales on TackTack since 2021, used Voltaire Design saddles sold for a median of $3,250, with
          the middle half between $2,700 and $3,950. That&apos;s several hundred dollars above CWD, Devoucoux and Antares.
        </P>
        <PriceTable
          rows={[
            ['Palm Beach', 3500, '128'],
            ['Stuttgart', 3500, '41'],
            ['Lexington', 3100, '16'],
            ['Adelaide', 2595, '11']
          ]}
        />
        <P>
          Seat size moves the price less than you&apos;d expect: most sizes from 16.5&quot; to 18.5&quot; sell for $3,100
          to $3,500. The yearly median has stayed between $3,000 and $3,600 since 2021.
        </P>
        <H3>Does a Voltaire really hold its value better?</H3>
        <P>
          On sale prices, yes, but with a catch on age. Young Voltaires ask a few hundred dollars more than a CWD or
          Devoucoux of the same age, and that premium has mostly disappeared by about year six. Voltaire&apos;s edge is
          strongest on newer saddles, especially the Palm Beach.
        </P>

        <H2 id="stamp">How to read a Voltaire stamp</H2>
        <Stamp
          code="462 15 17 3AA M/M 15"
          parts={[
            ['462', 'The saddle’s own reference number'],
            ['15', 'Year made (2015)'],
            ['17', 'Seat size in inches'],
            ['3AA', 'Flap: the number is the length (0 to 5); A is forward, AA extra forward'],
            ['M/M', 'Tree width: M/M is medium'],
            ['15', 'Panel configuration code']
          ]}
        />
        <P>
          The layout shifts a little from year to year and with how much the saddle was customized, so you may also see PRO
          (Pro panels) or codes like B10 and D10, which usually note panel adjustments. If anything is unclear, send the
          full stamp to a Voltaire rep.
        </P>

        <ShoppingTips brand="Voltaire" />
        <SourceNote />
      </>
    );
  }
};

const butet: BrandContent = {
  metaTitle: 'Used Butet Saddles for Sale: Prices, Seat Styles & Stamp Guide',
  metaDescription:
    'Used Butet saddles for sale, with real sale prices by seat style and size, how Butet prices have climbed since 2021, and how to read a Butet stamp.',
  intro:
    'Used Butet saddles sell for a median of about $2,500, and prices have jumped since 2024, from a $2,300 median to $3,400 in 2026. Below are the saddles for sale now, what they sell for, and how to read a Butet stamp.',
  faqs: [
    {
      q: 'How much is a used Butet saddle worth?',
      a: 'Across 221 completed sales on TackTack, used Butet saddles sold for a median of $2,500, and the middle half sold between $1,700 and $3,350. Prices have risen recently: the median sale was $2,200 in 2021 and $3,400 in 2026.'
    },
    {
      q: 'What do P, M and L seat mean on a Butet?',
      a: 'They are Butet’s seat styles, stamped as a letter. On TackTack, L-seat Butets sold for a median of about $3,000, P-seat for about $2,900 and M-seat for about $2,800.'
    },
    {
      q: 'How do I tell what year my Butet was made?',
      a: 'On a stamp like "2.5 L 17 23 S DF MOS 22 0974", the 22 near the end is the year (2022) and 0974 is the saddle’s reference number.'
    },
    {
      q: 'Is the tree width on a Butet stamp?',
      a: 'Usually, yes. In "2.5 L 17 23 S DF MOS 22 0974", the 23 is the seat width and the S is the tree width. Still measure the tree points yourself, since panels can be customized.'
    }
  ],
  Body: function ButetBody() {
    return (
      <>
        <H2 id="prices">What a used Butet sells for</H2>
        <P>
          Across 221 completed sales on TackTack since 2021, used Butet saddles sold for a median of $2,500, with the
          middle half between $1,700 and $3,350. That wide range is mostly age and seat size.
        </P>
        <PriceTable
          first="Seat style"
          rows={[
            ['L seat', 3000, '36'],
            ['P seat', 2900, '61'],
            ['M seat', 2800, '29']
          ]}
        />
        <P>
          Butet is the one French brand whose used prices have clearly been rising. The median sale went from $2,200 in
          2021 to $2,900 in 2025 and $3,400 so far in 2026. If you&apos;ve been holding off on selling a Butet, prices are
          on your side right now.
        </P>
        <P>
          The 17.5&quot; seat sells best, at a median of about $2,650; 17&quot; and 18&quot; seats sell for about $2,200 to
          $2,300. Butets also lose value like other French saddles: a three- to five-year-old Butet asks about half of what
          it cost new.
        </P>

        <H2 id="stamp">How to read a Butet stamp</H2>
        <Stamp
          code="2.5 L 17 23 S DF MOS 22 0974"
          parts={[
            ['2.5', 'Flap'],
            ['L', 'Seat style (P, M or L)'],
            ['17', 'Seat size in inches'],
            ['23', 'Seat width'],
            ['S', 'Tree width'],
            ['DF', 'Panel modification (Butet panels are fully customizable)'],
            ['MOS', 'Soft panel'],
            ['22', 'Year made (2022)'],
            ['0974', 'The saddle’s own reference number']
          ]}
        />
        <P>
          Because Butet panels are built to order, two Butets with the same seat and tree can fit a horse differently.
          Check the panel codes and ask the seller whether the saddle has been reflocked or changed since.
        </P>

        <ShoppingTips brand="Butet" />
        <SourceNote />
      </>
    );
  }
};

const stubben: BrandContent = {
  metaTitle: 'Used Stubben Saddles for Sale: Prices, Tree Sizes & Serial Numbers',
  metaDescription:
    'Used Stubben saddles for sale, with real sale prices by seat size, how to find the tree width in centimeters, and how to look up a Stubben serial number.',
  intro:
    'Used Stubben saddles sell for a median of about $1,500, but the range is huge, from a few hundred dollars to over $2,000. Below are the saddles for sale now, what decides the price, and how to read a Stubben serial number.',
  faqs: [
    {
      q: 'How much is a used Stubben saddle worth?',
      a: 'Across 148 completed sales on TackTack, used Stubben saddles sold for a median of $1,500, and the middle half sold between $600 and $2,395. Age and model explain most of that range: Stubben has been making saddles for generations, and older ones sell for much less.'
    },
    {
      q: 'Where is the tree width on a Stubben?',
      a: 'Look on the off-side (right) billet guard. The serial number is there, and the tree width is usually a number between 27 and 32 on its own line below it. That number is the tree width in centimeters.'
    },
    {
      q: 'How do I find out what year my Stubben was made?',
      a: 'You can’t read the year from the number yourself. Send the serial number to Stübben: their directory lists the model, year, tree width and seat size, and saddles made in 2000 or later are sure to be in it.'
    },
    {
      q: 'What seat size Stubben sells best?',
      a: 'The 17.5" seat is the most traded and sells for a median of about $1,900. A 17" sells for about $1,200 and a 16.5" for about $750.'
    }
  ],
  Body: function StubbenBody() {
    return (
      <>
        <H2 id="prices">What a used Stubben sells for</H2>
        <P>
          Across 148 completed sales on TackTack since 2021, used Stubben saddles sold for a median of $1,500, with the
          middle half between $600 and $2,395. That&apos;s a far wider spread than the French brands, because used Stubbens
          range from current models to saddles that are decades old.
        </P>
        <PriceTable
          first="Seat size"
          rows={[
            ['17.5"', 1895, '60'],
            ['18"', 1600, '33'],
            ['17"', 1200, '30'],
            ['16.5"', 750, '12']
          ]}
        />
        <P>
          Seat size matters more for Stubben than for most brands: a 17.5&quot; sells for more than twice what a
          16.5&quot; does. The year matters most of all, so find it out before you price or buy.
        </P>

        <H2 id="serial">How to read a Stubben serial number</H2>
        <P>
          Stubben doesn&apos;t use a code you can decode yourself the way the French brands do. Here&apos;s what you can find:
        </P>
        <UL>
          <li>
            <strong>Where:</strong> the serial number is on the off-side (right) billet guard, under the flap.
          </li>
          <li>
            <strong>Tree width:</strong> a number on its own line below the serial, usually between 27 and 32. It&apos;s the
            tree width in centimeters; a 32 is wide for Stubben.
          </li>
          <li>
            <strong>Year and model:</strong> send the serial number to Stübben. Their directory lists the model, year, tree
            width and seat size, and any saddle made in 2000 or later is sure to be in it.
          </li>
        </UL>

        <ShoppingTips brand="Stubben" />
        <SourceNote />
      </>
    );
  }
};

export const BRAND_CONTENT: Record<string, BrandContent> = {
  cwd,
  devoucoux,
  antares,
  'voltaire-design': voltaire,
  butet,
  stubben
};
