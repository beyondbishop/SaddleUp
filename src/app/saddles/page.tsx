import { createClient } from '@/lib/supabase/server';
import { approvedBrands } from '@/lib/brands-server';
import FilterSidebar from '@/components/FilterSidebar';
import SaddleCard from '@/components/SaddleCard';
import { DISCIPLINE_LABELS, TREE_WIDTH_LABELS, Listing } from '@/lib/types';
import type { Metadata } from 'next';
import { brandPath, disciplinePath, seatFromSlug, seatPath, seatSlug, treePath } from '@/lib/seo';
import type { Discipline, TreeWidth } from '@/lib/types';
import { applyCriteria, describeCriteria, filtersOnOptionalDetails, hasCriteria, parseCriteria, searchUrl, FOR_SALE } from '@/lib/search';
import SaveSearchButton from '@/components/lists/SaveSearchButton';
import ListCriteriaBanner from '@/components/lists/ListCriteriaBanner';
import { isUuid } from '@/lib/lists-server';
import { cookies, headers } from 'next/headers';
import { DISTANCE_OPTIONS, ZIP_COOKIE, formatMiles, memberZip, milesBetween, pointForListing, viewerLocation } from '@/lib/distance';
import { getSellerChips } from '@/lib/avatar';
import RememberZip from '@/components/search/RememberZip';

const PAGE_SIZE = 48;
/** With a distance filter we check every matching saddle's location, up to this many. */
const DISTANCE_SCAN = 1000;

type SP = Record<string, string | string[] | undefined>;

// Build a human-readable, SEO-friendly title/description from whatever
// filters are active — e.g. "16.5in Antares Medium Tree Hunter/Jumper Saddles"
export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const parts: string[] = [];
  if (searchParams.seat_min) parts.push(`${searchParams.seat_min}in`);
  if (searchParams.brand) parts.push(String(searchParams.brand));
  if (searchParams.tree) {
    const trees = Array.isArray(searchParams.tree) ? searchParams.tree : [searchParams.tree];
    parts.push(trees.map((t) => TREE_WIDTH_LABELS[t as keyof typeof TREE_WIDTH_LABELS] ?? t).join('/') + ' Tree');
  }
  if (searchParams.discipline) {
    parts.push(DISCIPLINE_LABELS[searchParams.discipline as keyof typeof DISCIPLINE_LABELS] ?? '');
  }
  const title = parts.length ? `${parts.join(' ')} Saddles For Sale` : 'Used English Saddles for Sale: Close Contact, Eventing & Dressage';
  const used = Object.entries(searchParams).filter(([, v]) => v !== undefined && v !== '');
  if (used.length === 0) {
    return {
      title,
      description:
        'Shop used saddles from verified sellers: close contact, dressage, eventing, all purpose and western. Filter by seat size, tree width and brand, with a 5-day inspection window on every purchase.',
      alternates: { canonical: '/saddles' }
    };
  }
  // A filtered search with nothing in it is an empty page to Google (a "soft 404"), so keep it out of results.
  const supabase = createClient();
  const criteria = parseCriteria(searchParams);
  const brandId = criteria.brand
    ? ((await supabase.from('brands').select('id').eq('slug', criteria.brand).maybeSingle()).data?.id ?? null)
    : null;
  const { count } = await applyCriteria(
    supabase.from('listings').select('id', { count: 'exact', head: true }).or(FOR_SALE),
    criteria,
    brandId
  );
  const empty = count === 0 || (criteria.brand && brandId === null);
  const only = used.length === 1 ? used[0] : null;
  const disciplineKey = only?.[0] === 'discipline' ? String(only[1]) : null;
  const treeKey = only?.[0] === 'tree' && !Array.isArray(only[1]) ? String(only[1]) : null;
  // One exact seat size (seat_min = seat_max, nothing else) has its own landing page.
  const seat =
    used.length === 2 && searchParams.seat_min && searchParams.seat_min === searchParams.seat_max
      ? seatFromSlug(String(searchParams.seat_min).replace('.', '-'))
      : null;
  const canonical =
    disciplineKey && disciplineKey in DISCIPLINE_LABELS
      ? disciplinePath(disciplineKey as Discipline)
      : only?.[0] === 'brand'
        ? brandPath(String(only[1]))
        : treeKey && treeKey in TREE_WIDTH_LABELS
          ? treePath(treeKey as TreeWidth)
          : seat !== null
            ? seatPath(seat)
            : '/saddles';
  return {
    title,
    description: `${title} on SaddleUp — matched to your horse's back width and your seat size. Buy direct from verified sellers.`,
    alternates: { canonical },
    // Combinations of several filters are for shoppers, not for search results.
    robots: empty || (used.length > 1 && seat === null) ? { index: false, follow: true } : undefined
  };
}

export default async function SaddlesPage({ searchParams }: { searchParams: SP }) {
  const supabase = createClient();
  const brands = (await approvedBrands(supabase)) as { id: number; name: string; slug: string }[];
  const criteria = parseCriteria(searchParams);
  const brand = criteria.brand ? brands?.find((b) => b.slug === criteria.brand) : undefined;
  // Brand filter only offers brands with a saddle for sale right now (plus the one already picked).
  const { data: stocked } = await supabase.from('listings').select('brand_id, seat_size, discipline').or(FOR_SALE);
  const stockedIds = new Set((stocked ?? []).map((r) => r.brand_id));
  const brandOptions = stocked ? brands.filter((b) => stockedIds.has(b.id) || b.id === brand?.id) : brands;

  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const near = /^\d{5}$/.test(first(searchParams.near) ?? '') ? first(searchParams.near)! : null;
  const withinRaw = Number(first(searchParams.within));
  const within = (DISTANCE_OPTIONS as readonly number[]).includes(withinRaw) ? withinRaw : null;
  const {
    data: { user }
  } = await supabase.auth.getUser();
  const viewer = viewerLocation({
    typed: near,
    saved: cookies().get(ZIP_COOKIE)?.value,
    member: await memberZip(supabase, user),
    headers: headers()
  });

  const query = applyCriteria(
    supabase
      .from('listings')
      .select('*, brands(name, slug)', { count: 'exact' })
      .or(FOR_SALE)
      .order('created_at', { ascending: false }),
    criteria,
    brand?.id ?? null
  );
  const filterByDistance = !!(within && viewer);
  const res = await query.limit(filterByDistance ? DISTANCE_SCAN : PAGE_SIZE);
  const error = res.error;

  // Miles from the shopper to each saddle (when we know roughly where they are).
  const miles = new Map<string, number>();
  if (viewer) {
    for (const l of (res.data ?? []) as any[]) {
      const p = pointForListing(l);
      if (p) miles.set(l.id, milesBetween(viewer, p));
    }
  }
  let listings = res.data as unknown as Listing[] | null;
  let total = res.count ?? listings?.length ?? 0;
  if (filterByDistance && listings) {
    // Within the distance, nearest first. Saddles with no location can't be placed, so they're left out.
    listings = listings
      .filter((l) => (miles.get(l.id) ?? Infinity) <= within!)
      .sort((a, b) => miles.get(a.id)! - miles.get(b.id)!);
    total = listings.length;
    listings = listings.slice(0, PAGE_SIZE);
  }
  const sellers = await getSellerChips((listings ?? []).map((l) => l.seller_id));
  const summary = describeCriteria(criteria, brand?.name);
  const listParam = Array.isArray(searchParams.list) ? searchParams.list[0] : searchParams.list;
  // The unfiltered page is the main shop page in search results, so it gets a real heading, a short
  // intro and links into the brand, discipline and seat size pages (with stock right now).
  const isMainPage = !hasCriteria(criteria) && !filterByDistance && !listParam;
  const stockedDisciplines = Array.from(new Set((stocked ?? []).map((r) => r.discipline as Discipline)))
    .filter((d) => d in DISCIPLINE_LABELS);
  const stockedSeats = Array.from(new Set((stocked ?? []).map((r) => Number(r.seat_size))))
    .filter((n) => seatFromSlug(seatSlug(n)) !== null)
    .sort((a, b) => a - b);
  if (filterByDistance) summary.push(`Within ${within} miles of ${viewer!.label}`);

  // /saddles?list=<id>: choosing filters for one of the buyer's lists.
  const editingList =
    user && isUuid(listParam)
      ? (await supabase.from('buyer_lists').select('id, name').eq('id', listParam).maybeSingle()).data
      : null;
  const keepList = (url: string) =>
    editingList ? `${url}${url.includes('?') ? '&' : '?'}list=${editingList.id}` : url;

  return (
    <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6 py-8">
      <FilterSidebar brands={brandOptions} criteria={criteria} listId={editingList?.id}
        near={near ?? (viewer?.source === 'saved' || viewer?.source === 'member' ? viewer.zip : null)} within={within}
        locationLabel={viewer?.source === 'ip' ? viewer.label : null} />
      {near && <RememberZip zip={near} />}
      <div>
        {editingList && (
          <ListCriteriaBanner listId={editingList.id} listName={editingList.name} hasFilters={hasCriteria(criteria)} />
        )}
        {isMainPage ? (
          <>
            <h1 className="text-2xl font-bold text-saddle-brown">Used saddles for sale</h1>
            <p className="text-sm text-gray-700 mt-2 max-w-3xl">
              {total} used {total === 1 ? 'saddle' : 'saddles'} from verified sellers: close contact, dressage, eventing,
              all purpose and western. Every listing shows its seat size, tree width and condition, and every purchase
              comes with a 5-day inspection window, so you can try the saddle on your horse before the sale is final.
              Not sure what fits? <a href="/match" className="underline">Match a saddle to your horse</a> or read{' '}
              <a href="/guides/how-to-measure-a-saddle" className="underline">how to measure a saddle</a>.
            </p>
          </>
        ) : (
          <h1 className="text-2xl font-bold text-saddle-brown">
            {total} {total === 1 ? 'saddle' : 'saddles'} found
          </h1>
        )}
        {summary.length > 0 && (
          <p className="text-sm text-gray-600 mt-1">
            {summary.join(' · ')} ·{' '}
            <a href={keepList('/saddles')} className="underline">Clear filters</a>
          </p>
        )}
        {!editingList && hasCriteria(criteria) && (
          <div className="mt-3">
            <SaveSearchButton suggestedName={summary.slice(0, 3).join(', ')} signedIn={!!user} />
          </div>
        )}
        {total > PAGE_SIZE && (
          <p className="text-sm text-gray-500 mt-1">Showing the {filterByDistance ? 'nearest' : 'newest'} {PAGE_SIZE}. Narrow your filters to see more.</p>
        )}
        {error && <p className="text-red-600 text-sm my-4">Something went wrong loading saddles. Please try again.</p>}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
          {listings?.map((listing) => (
            <SaddleCard key={listing.id} listing={listing} seller={listing.seller_id ? sellers[listing.seller_id] : null}
              distance={user && listing.seller_id === user.id ? 'Your saddle' : miles.has(listing.id) ? formatMiles(miles.get(listing.id)!) : null} />
          ))}
        </div>
        {isMainPage && (
          <nav aria-label="Shop by" className="mt-12 border-t pt-6 space-y-4 text-sm">
            {brandOptions.length > 0 && (
              <div>
                <h2 className="font-semibold text-saddle-brown mb-2">Shop used saddles by brand</h2>
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {brandOptions.map((b) => (
                    <li key={b.id}><a href={brandPath(b.slug)} className="underline">Used {b.name} saddles</a></li>
                  ))}
                </ul>
              </div>
            )}
            {stockedDisciplines.length > 0 && (
              <div>
                <h2 className="font-semibold text-saddle-brown mb-2">Shop by discipline</h2>
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {stockedDisciplines.map((d) => (
                    <li key={d}><a href={disciplinePath(d)} className="underline">{DISCIPLINE_LABELS[d]} saddles</a></li>
                  ))}
                </ul>
              </div>
            )}
            {stockedSeats.length > 0 && (
              <div>
                <h2 className="font-semibold text-saddle-brown mb-2">Shop by seat size</h2>
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {stockedSeats.map((n) => (
                    <li key={n}><a href={seatPath(n)} className="underline">{n}&quot; saddles</a></li>
                  ))}
                </ul>
              </div>
            )}
          </nav>
        )}
        {!error && total === 0 && (
          <div className="text-center py-16">
            <p className="mb-2">No saddles match those filters yet.</p>
            {filterByDistance && within! < 500 && (
              <p className="mb-4 text-sm">
                <a href={keepList(`${searchUrl(criteria)}${searchUrl(criteria).includes('?') ? '&' : '?'}within=${DISTANCE_OPTIONS.find((m) => m > within!)}${near ? `&near=${near}` : ''}`)}
                  className="text-saddle-green underline">Look a little further away</a>
              </p>
            )}
            {filtersOnOptionalDetails(criteria) && !criteria.include_unknown && (
              <p className="mb-4 text-sm">
                <a href={keepList(searchUrl({ ...criteria, include_unknown: true }))} className="text-saddle-green underline">
                  Include saddles where the seller didn&apos;t state those details
                </a>
              </p>
            )}
            {!editingList && hasCriteria(criteria) && (
              <p className="text-sm text-gray-600">
                Save this search as a list above, and new matches will show up there as they&apos;re listed.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
