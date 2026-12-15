import { createClient, createAdminClient } from '@/lib/supabase/server';
import OrderProgress from '@/components/orders/OrderProgress';
import { orderStage, publicSaleLabel } from '@/lib/order-rules';
import FairPriceRange from '@/components/FairPriceRange';
import { TREE_WIDTH_LABELS, DISCIPLINE_LABELS, PANEL_FLOCKING_LABELS, TRIAL_POLICY_LABELS, Listing } from '@/lib/types';
import FavoriteButton from '@/components/FavoriteButton';
import PhotoGallery from '@/components/PhotoGallery';
import { SITE_URL, brandPath, disciplinePath, seatPath, treePath } from '@/lib/seo';
import ViewTracker from '@/components/ViewTracker';
import BuyButton from '@/components/BuyButton';
import InquiryBox from '@/components/InquiryBox';
import MessageSeller from '@/components/MessageSeller';
import { cachedShippingEstimate, HANDLING_DAYS, RETURN_DAYS, TRANSIT_DAYS } from '@/lib/merchant';
import type { Metadata } from 'next';
import { CONDITION_LABELS, isForSale, type Condition } from '@/lib/search';
import { getViewer } from '@/lib/roles';

const NotStated = () => <span className="text-gray-500 italic">Not stated</span>;
import { notFound, permanentRedirect } from 'next/navigation';
import Avatar from '@/components/Avatar';
import { getSellerFace } from '@/lib/avatar';
import { sellerRating } from '@/lib/reviews';

async function getListing(slug: string) {
  const supabase = createClient();
  const { data } = await supabase
    .from('listings')
    .select('*, brands(name, slug)')
    .eq('slug', slug)
    .single();
  if (data) return data as unknown as Listing;
  // Sold saddles stay public (On Trial, then Sold), but row-level security only shows shoppers
  // listings that are for sale, so read sold ones with the service key. Nothing else.
  const { data: sold } = await createAdminClient()
    .from('listings')
    .select('*, brands(name, slug)')
    .eq('slug', slug)
    .eq('status', 'sold')
    .maybeSingle();
  return sold as unknown as Listing | null;
}

/** "Close Contact", "Dressage"… the saddle type shoppers search for. */
const SADDLE_TYPE: Record<Listing['discipline'], string> = {
  hunter_jumper: 'Close Contact',
  dressage: 'Dressage',
  all_purpose: 'All Purpose',
  eventing: 'Eventing',
  pony_child: 'Pony',
  western: 'Western',
  endurance: 'Endurance'
};

/** Search-friendly title: "Used 17" Prestige X-Meredith Close Contact Saddle, Medium Tree". */
function seoTitle(l: Listing) {
  const used = l.condition === 'new' ? '' : 'Used ';
  const brand = l.brands?.name && l.brands.slug !== 'other' ? `${l.brands.name} ` : '';
  const tree = l.tree_width ? `, ${TREE_WIDTH_LABELS[l.tree_width]} Tree` : '';
  return `${used}${l.seat_size}" ${brand}${l.model} ${SADDLE_TYPE[l.discipline]} Saddle${tree}`;
}

/** A listing taken down (or never public): send search traffic to its brand page instead of a 404. */
async function goneListingRedirect(slug: string) {
  const { data } = await createAdminClient()
    .from('listings')
    .select('status, brands(slug)')
    .eq('slug', slug)
    .maybeSingle();
  if (!data || data.status !== 'removed') return;
  const brand = (data.brands as unknown as { slug: string } | null)?.slug;
  permanentRedirect(brand && brand !== 'other' ? brandPath(brand) : '/saddles');
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const listing = await getListing(params.slug);
  if (!listing) return {};
  const title = seoTitle(listing);
  const price = (listing.price_cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const condition = listing.condition ? (CONDITION_LABELS[listing.condition as Condition] ?? listing.condition).toLowerCase() : null;
  return {
    title,
    description:
      listing.meta_description ??
      `${title} for sale, ${price}${condition ? `, ${condition} condition` : ''}. 5-day fit check with payment held, and insured shipping on SaddleUp.`,
    alternates: { canonical: `/saddles/${listing.slug}` },
    openGraph: { images: listing.images?.[0] ? [listing.images[0]] : [] },
    // Saddles shoppers can see (live, plus unclaimed ones showing on the site) belong in search
    // results; drafts, hidden, removed, mid-sale and sold saddles stay out.
    robots: isForSale(listing) ? undefined : { index: false, follow: false }
  };
}

export default async function ListingPage({ params }: { params: { slug: string } }) {
  const listing = await getListing(params.slug);
  if (!listing) {
    await goneListingRedirect(params.slug);
    return notFound();
  }

  const price = listing.price_cents / 100;

  // Owners and admins can open listings that aren't public yet; tell them so.
  const { user, isAdmin, viewingAsMember } = await getViewer();
  // The sale behind a sold saddle (orders are private, so read with the service key and only
  // show the buyer/seller the details).
  const order =
    listing.status === 'sold'
      ? (
          await createAdminClient()
            .from('orders')
            // '*' so newer columns (e.g. fulfillment, after the pickup SQL) come through when they exist.
            .select('*')
            .eq('listing_id', listing.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle()
        ).data
      : null;
  // Shoppers see "On Trial" while the sale is in progress, then "Sold".
  const saleLabel = order ? publicSaleLabel(orderStage(order)) : null;
  const orderRole: 'buyer' | 'seller' | 'admin' | null = !order || !user
    ? null
    : user.id === order.buyer_id
      ? 'buyer'
      : user.id === order.seller_id
        ? 'seller'
        : isAdmin
          ? 'admin'
          : null;

  // A saddle mid-checkout (pending_sale) is still public; it just can't be bought by others.
  // A sold saddle stays public too, marked On Trial / Sold.
  const notPublic = !isForSale(listing) && listing.status !== 'pending_sale' && !saleLabel;
  // Unclaimed but shown: the seller hasn't joined yet, so shoppers message SaddleUp instead.
  // An admin previewing as a member: the database still lets them read hidden listings, so hide
  // anyone else's here, as a member would see it.
  if (viewingAsMember && notPublic && listing.seller_id !== user?.id) return notFound();
  const awaitingSeller = listing.status === 'unclaimed' && !notPublic;
  const canEdit = !!user && (listing.seller_id === user.id || notPublic || isAdmin);
  const seller = await getSellerFace(listing.seller_id);
  // Shoppers can message the seller while it's for sale (not on their own listing).
  const canMessageSeller = !!listing.seller_id && !awaitingSeller && !saleLabel && user?.id !== listing.seller_id;
  const rating = listing.seller_id ? await sellerRating(listing.seller_id) : null;

  // Structured data: helps Google *and* AI answer engines (GEO) surface this
  // exact saddle when someone searches "16.5 medium tree Antares for sale".
  // Shipping and returns for Google Shopping, only on saddles that can be bought now. Uses the
  // feed's cached carrier quotes (no carrier call on page view).
  const buyable = listing.status === 'active';
  const shipCents = buyable ? await cachedShippingEstimate(listing.id, listing.price_cents) : null;
  const days = (r: { min: number; max: number }) => ({ '@type': 'QuantitativeValue', minValue: r.min, maxValue: r.max, unitCode: 'DAY' });
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${listing.seat_size}" ${listing.brands?.name ? `${listing.brands.name} ` : ''}${listing.model}`,
    description: listing.description,
    image: listing.images,
    brand: { '@type': 'Brand', name: listing.brands?.name },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price,
      availability:
        listing.status === 'active' || awaitingSeller
          ? 'https://schema.org/InStock'
          : listing.status === 'sold'
            ? 'https://schema.org/SoldOut'
            : 'https://schema.org/LimitedAvailability',
      url: `${SITE_URL}/saddles/${listing.slug}`,
      // "New / never used" saddles are new; everything else on SaddleUp is used.
      itemCondition: listing.condition === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
      ...(buyable && {
        // The 5-day trial: return within 5 days of delivery; the buyer pays return shipping
        // unless the saddle isn't as described (terms, section 2).
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'US',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: RETURN_DAYS,
          returnMethod: 'https://schema.org/ReturnByMail',
          returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility'
        }
      }),
      ...(shipCents !== null && {
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: { '@type': 'MonetaryAmount', value: (shipCents / 100).toFixed(2), currency: 'USD' },
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'US' },
          deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: days(HANDLING_DAYS), transitTime: days(TRANSIT_DAYS) }
        }
      })
    },
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Seat Size', value: `${listing.seat_size} in` },
      ...(listing.tree_width ? [{ '@type': 'PropertyValue', name: 'Tree Width', value: TREE_WIDTH_LABELS[listing.tree_width] }] : []),
      { '@type': 'PropertyValue', name: 'Discipline', value: DISCIPLINE_LABELS[listing.discipline] }
    ]
  };

  const brandSlug = listing.brands?.slug && listing.brands.slug !== 'other' ? listing.brands.slug : null;
  const crumbs = [
    { name: 'Saddles', path: '/saddles' },
    ...(brandSlug ? [{ name: listing.brands!.name, path: brandPath(brandSlug) }] : []),
    { name: `${listing.seat_size}"`, path: seatPath(Number(listing.seat_size)) }
  ];
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      ...crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${SITE_URL}${c.path}` })),
      { '@type': 'ListItem', position: crumbs.length + 1, name: `${listing.brands?.name ?? ''} ${listing.model}`.trim() }
    ]
  };

  return (
    <div className="py-8 grid grid-cols-1 md:grid-cols-2 gap-8">
      <nav aria-label="Breadcrumb" className="md:col-span-2 -mb-4 text-sm text-saddle-muted">
        {crumbs.map((c) => (
          <span key={c.path}>
            <a href={c.path} className="hover:underline">{c.name}</a> ›{' '}
          </span>
        ))}
        <span>{listing.model}</span>
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      {(notPublic || canEdit || (awaitingSeller && isAdmin)) && (
        <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 bg-saddle-sand border border-saddle-line rounded p-3 text-sm">
          <span>
            {notPublic
              ? listing.status === 'draft'
                ? 'Waiting for review — only you and SaddleUp admins can see this listing.'
                : `This listing is ${listing.status.replace('_', ' ')} and isn't public.`
              : awaitingSeller
                ? 'Not claimed yet. It shows on the site, and messages about it come to you.'
                : user?.id === listing.seller_id
                  ? 'This is your listing.'
                  : `You’re viewing ${seller?.firstName ? `${seller.firstName}’s` : 'this'} listing as an admin.`}
          </span>
          {canEdit && (
            <a href={`/dashboard/listings/${listing.id}/edit`} className="underline font-semibold text-saddle-brown">
              Edit listing
            </a>
          )}
        </div>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {isForSale(listing) && <ViewTracker listingId={listing.id} />}

      <div className="space-y-4 min-w-0">
      <PhotoGallery images={listing.images ?? []} alt={`${listing.seat_size}" ${listing.brands?.name ?? ''} ${listing.model}`}>
        <FavoriteButton listingId={listing.id} className="absolute top-3 right-3" />
      </PhotoGallery>

      {listing.video_url && (
        <video
          src={listing.video_url}
          controls
          playsInline
          preload="metadata"
          poster={listing.images?.[0]}
          aria-label={`Video of the ${listing.seat_size}" ${listing.brands?.name ?? ''} ${listing.model}`}
          className="w-full max-h-[28rem] rounded bg-black"
        />
      )}
      </div>

      <div>
        {saleLabel && (
          <span
            className={`inline-block mb-2 px-3 py-1 rounded-full text-sm font-semibold ${
              saleLabel === 'On Trial' ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-saddle-brown text-white'
            }`}
          >
            {saleLabel}
          </span>
        )}
        <h1 className="text-2xl font-bold text-saddle-brown">
          {listing.seat_size}&quot; {listing.brands?.name} {listing.model}
        </h1>
        <p className="text-3xl font-bold my-3">
          {price.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
        </p>
        <FairPriceRange price={price} low={(listing as any).price_range_low ?? null} high={(listing as any).price_range_high ?? null} />

        <h2 className="font-semibold text-saddle-ink mb-2">Specifications</h2>
        <dl className="grid grid-cols-2 gap-y-2 text-sm mb-6">
          {brandSlug && (
            <>
              <dt className="text-gray-500">Brand</dt>
              <dd>
                <a href={brandPath(brandSlug)} className="underline hover:text-saddle-brown">
                  {listing.brands!.name}
                </a>
              </dd>
            </>
          )}
          <dt className="text-gray-500">Seat Size</dt>
          <dd>
            <a href={seatPath(Number(listing.seat_size))} className="underline hover:text-saddle-brown">
              {listing.seat_size}&quot;
            </a>
          </dd>
          <dt className="text-gray-500">Discipline</dt>
          <dd>
            <a href={disciplinePath(listing.discipline)} className="underline hover:text-saddle-brown">
              {DISCIPLINE_LABELS[listing.discipline]}
            </a>
          </dd>
          <dt className="text-gray-500">Tree Width</dt>
          <dd>
            {listing.tree_width ? (
              <>
                <a href={treePath(listing.tree_width)} className="underline hover:text-saddle-brown">
                  {TREE_WIDTH_LABELS[listing.tree_width]}
                </a>{' '}
                <span className="text-gray-500 text-xs">(seller-reported)</span></>
            ) : canEdit ? (
              <span className="text-sm">
                <NotStated />{' '}
                <a href="/guides/how-to-measure-a-saddle#tree" className="underline text-saddle-brown">How to find it</a>
                {' · '}
                <a href={`/dashboard/listings/${listing.id}/edit`} className="underline text-saddle-brown">Add it</a>
              </span>
            ) : (
              <NotStated />
            )}
          </dd>
          <dt className="text-gray-500">Leather Color</dt>
          <dd className="capitalize">{listing.color ?? <NotStated />}</dd>
          <dt className="text-gray-500">Panels</dt>
          <dd>{listing.panel_flocking ? PANEL_FLOCKING_LABELS[listing.panel_flocking] : <NotStated />}</dd>
          <dt className="text-gray-500">Flap / Panel</dt>
          <dd>{listing.panel_type ?? <NotStated />}</dd>
          <dt className="text-gray-500">Condition</dt>
          <dd>{listing.condition ? CONDITION_LABELS[listing.condition as Condition] ?? listing.condition : <NotStated />}</dd>
          <dt className="text-gray-500">Year</dt>
          <dd>{listing.year_manufactured ?? <NotStated />}</dd>
          <dt className="text-gray-500">Location</dt>
          <dd>{[listing.location_city, listing.location_state].filter(Boolean).join(', ') || <NotStated />}</dd>
          <dt className="text-gray-500">Delivery</dt>
          <dd>
            {listing.pickup_available
              ? `Insured shipping or local pickup${listing.location_city ? ` near ${[listing.location_city, listing.location_state].filter(Boolean).join(', ')}` : ''}`
              : 'Insured shipping, signature on delivery'}
            {listing.pickup_available && listing.pickup_note && (
              <span className="block text-xs text-gray-500">{listing.pickup_note}</span>
            )}
          </dd>
          <dt className="text-gray-500">Trials</dt>
          <dd>{listing.trial_policy ? TRIAL_POLICY_LABELS[listing.trial_policy as keyof typeof TRIAL_POLICY_LABELS] : 'Ask the seller'}</dd>
        </dl>

        {seller ? (
          <>
          <div className="mb-4 p-3 bg-white border border-saddle-line rounded-lg space-y-3">
            <a href={`/sellers/${seller.id}`} className="group flex items-center gap-3">
              <Avatar url={seller.avatarUrl} initials={seller.initials} size={56} />
              <span>
                <span className="block text-xs text-saddle-muted">Sold by</span>
                <span className="block font-semibold text-saddle-ink">{seller.firstName}</span>
                {rating?.average ? (
                  <span className="block text-sm text-saddle-ink">
                    <span className="text-amber-500">★</span> {rating.average.toFixed(1)}{' '}
                    <span className="text-saddle-muted">({rating.count} review{rating.count === 1 ? '' : 's'})</span>
                  </span>
                ) : null}
                <span className="block text-sm underline text-saddle-brown group-hover:text-saddle-ink">View profile & reviews</span>
              </span>
            </a>
            {canMessageSeller && <MessageSeller listingId={listing.id} sellerId={listing.seller_id!} firstName={seller.firstName} signedIn={!!user} />}
          </div>
          {rating?.quotes[0] && (
            <figure className="-mt-2 mb-4 px-3 py-2 border-l-2 border-amber-400 text-sm">
              <blockquote className="italic text-saddle-ink">“{rating.quotes[0].comment}”</blockquote>
              <figcaption className="text-xs text-saddle-muted mt-1">
                {rating.quotes[0].reviewer_first_name ?? 'A buyer'}, who bought {rating.quotes[0].saddle_label ? `a ${rating.quotes[0].saddle_label}` : 'a saddle'} from {seller.firstName}
              </figcaption>
            </figure>
          )}
          </>
        ) : listing.seller_id ? (
          <p className="mb-2">
            <a href={`/sellers/${listing.seller_id}`} className="text-sm underline text-saddle-brown">View seller profile & reviews</a>
          </p>
        ) : null}

        <h2 className="font-semibold text-saddle-ink mb-2">About this saddle</h2>
        <p className="mb-6 whitespace-pre-line">{listing.description}</p>

        {awaitingSeller ? (
          <div className="bg-saddle-sand border border-saddle-line rounded-lg p-4">
            <p className="font-semibold text-saddle-ink">Interested in this saddle?</p>
            <p className="text-sm text-saddle-muted mt-1">
              Send us a message. We&apos;ll pass it to the seller and get back to you with their answer.
            </p>
            <InquiryBox listingId={listing.id} sellerId={null} buttonLabel="Message about this saddle" />
          </div>
        ) : saleLabel ? (
          <div className="bg-white border border-saddle-line rounded-lg p-4 space-y-3">
            {orderRole ? (
              <>
                <p className="font-semibold text-saddle-ink">
                  {orderRole === 'buyer' ? 'Your purchase' : orderRole === 'seller' ? 'Your sale' : 'Sale progress'}
                </p>
                <OrderProgress order={order!} role={orderRole} />
                <a
                  href={orderRole === 'buyer' ? `/orders/${order!.id}` : `/sales/${order!.id}`}
                  className="inline-block text-sm underline font-semibold text-saddle-brown"
                >
                  {orderRole === 'buyer' ? 'Go to your order' : 'Go to the sale'}
                </a>
              </>
            ) : (
              <p className="text-sm text-saddle-muted">
                {saleLabel === 'On Trial'
                  ? 'This saddle has sold and is with its buyer for a 5-day trial. If they send it back, it could be listed again.'
                  : 'This saddle has sold.'}{' '}
                <a href="/saddles" className="underline text-saddle-brown">Browse similar saddles</a>
              </p>
            )}
          </div>
        ) : (
          <>
            <BuyButton
              listingId={listing.id}
              priceCents={listing.price_cents}
              status={listing.status}
              pickupWhere={
                listing.pickup_available
                  ? [listing.location_city, listing.location_state].filter(Boolean).join(', ') || 'the seller’s location'
                  : null
              }
            />
            {canMessageSeller && (
              <p className="mt-3 text-sm">
                Questions?{' '}
                <a href="#message-seller" className="underline font-semibold text-saddle-brown">
                  {user ? `Message ${seller?.firstName ?? 'the seller'}` : 'Sign in to send a message'}
                </a>
              </p>
            )}
            {!seller && canMessageSeller && <InquiryBox listingId={listing.id} sellerId={listing.seller_id} />}
          </>
        )}
      </div>
    </div>
  );
}
