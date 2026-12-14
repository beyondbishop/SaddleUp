// ShipStation API (formerly ShipEngine): shipping quotes and labels with ShipStation's own
// discounted UPS/FedEx accounts (no volume minimum). Server-only (uses the secret key).
// Tracking still runs through Shippo (lib/shippo getTrack/registerTrack), which follows any
// UPS/FedEx/USPS number.
//
// Every outbound saddle: signature on delivery, insured for the full sale price with ParcelGuard
// (ShipStation's insurance, much cheaper than carrier declared value). Quotes include both.
import type { Address, Label, Parcel, Rate } from '@/lib/shippo';

const API = 'https://api.shipengine.com';

export function shipstationConfigured() {
  return !!process.env.SHIPSTATION_API_KEY;
}

async function ss<T = any>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const res = await fetch(API + path, {
    method,
    headers: { 'API-Key': process.env.SHIPSTATION_API_KEY ?? '', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store'
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const why = (json?.errors ?? []).map((e: any) => e.message).join(' ') || JSON.stringify(json).slice(0, 300);
    throw new Error(`ShipStation ${method} ${path} ${res.status}: ${why}`);
  }
  return json as T;
}

// Ground first, cheapest wins; USPS only if no UPS/FedEx rate comes back at all.
const OFFERED = ['ups_ground', 'fedex_ground', 'fedex_home_delivery', 'ups_3_day_select'];
const FALLBACK = ['usps_ground_advantage', 'usps_priority_mail'];

let carrierIds: Promise<string[]> | null = null;
/** ShipStation's own carrier accounts on this key (UPS, FedEx, Stamps.com/USPS). */
function getCarrierIds(): Promise<string[]> {
  carrierIds ??= ss<{ carriers: { carrier_id: string; carrier_code: string }[] }>('GET', '/v1/carriers')
    .then((r) => r.carriers.filter((c) => /^(ups|fedex|stamps_com|usps)/.test(c.carrier_code)).map((c) => c.carrier_id))
    .catch((e) => {
      carrierIds = null; // retry next time
      throw e;
    });
  return carrierIds;
}

/** City and state for a US ZIP (rates need them; the street doesn't change the price). */
const zipCache = new Map<string, { city: string; state: string }>();
async function placeFor(zip: string) {
  const hit = zipCache.get(zip);
  if (hit) return hit;
  const res = await fetch(`https://api.zippopotam.us/us/${zip}`, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`Unknown ZIP ${zip}`);
  const place = (await res.json())?.places?.[0];
  if (!place) throw new Error(`Unknown ZIP ${zip}`);
  const found = { city: place['place name'] as string, state: place['state abbreviation'] as string };
  zipCache.set(zip, found);
  return found;
}

const pkg = (p: Parcel, insuredCents: number) => ({
  weight: { value: p.weight, unit: 'pound' },
  dimensions: { unit: 'inch', length: p.length, width: p.width, height: p.height },
  insured_value: { currency: 'usd', amount: Number((insuredCents / 100).toFixed(2)) }
});

const cents = (m: { amount?: number } | null | undefined) => Math.round(Number(m?.amount ?? 0) * 100);

function pickRate(rates: any[], preferredService?: string | null): (Rate & { carrierId: string }) | null {
  const ok = (rates ?? []).filter((r) => !r.error_messages?.length && r.validation_status !== 'invalid');
  const primary = ok.filter((r) => OFFERED.includes(r.service_code));
  const usable = primary.length ? primary : ok.filter((r) => FALLBACK.includes(r.service_code));
  const total = (r: any) => cents(r.shipping_amount) + cents(r.insurance_amount) + cents(r.confirmation_amount) + cents(r.other_amount);
  const preferred = preferredService ? usable.find((r) => r.service_code === preferredService) : null;
  const best = preferred ?? usable.sort((a, b) => total(a) - total(b))[0];
  if (!best) return null;
  const carrier = String(best.carrier_code ?? '').replace(/_.*$/, '').replace('stamps', 'usps');
  return {
    objectId: best.rate_id,
    carrierId: best.carrier_id,
    amountCents: total(best),
    carrier: carrier.toUpperCase(),
    serviceToken: best.service_code,
    serviceName: best.service_type ?? best.service_code,
    estimatedDays: best.delivery_days ?? null
  };
}

/** Cheapest ground service between two ZIPs, signature required, insured for the saddle's value. */
export async function quoteByZip(fromZip: string, toZip: string, parcel: Parcel, insuredCents: number): Promise<Rate | null> {
  const [ids, from, to] = await Promise.all([getCarrierIds(), placeFor(fromZip), placeFor(toZip)]);
  const res = await ss('POST', '/v1/rates', {
    rate_options: { carrier_ids: ids },
    shipment: {
      validate_address: 'no_validation',
      ship_from: { name: 'Seller', phone: '0000000000', address_line1: 'Address', city_locality: from.city, state_province: from.state, postal_code: fromZip, country_code: 'US', address_residential_indicator: 'yes' },
      ship_to: { name: 'Buyer', phone: '0000000000', address_line1: 'Address', city_locality: to.city, state_province: to.state, postal_code: toZip, country_code: 'US', address_residential_indicator: 'yes' },
      confirmation: 'signature',
      insurance_provider: 'parcelguard',
      packages: [pkg(parcel, insuredCents)]
    }
  });
  const rate = pickRate(res.rate_response?.rates ?? []);
  if (!rate) return null;
  const { carrierId: _ignored, ...plain } = rate;
  return plain;
}

/** Buy the outbound label (same service the buyer was quoted when it's still offered). */
export async function buyLabel(from: Address, to: Address, parcel: Parcel, insuredCents: number, preferredService?: string | null): Promise<Label> {
  const addr = (a: Address, fallbackPhone: string) => ({
    name: a.name,
    phone: a.phone || fallbackPhone,
    address_line1: a.street1,
    address_line2: a.street2 || undefined,
    city_locality: a.city,
    state_province: a.state,
    postal_code: a.zip,
    country_code: 'US',
    address_residential_indicator: 'unknown'
  });
  const shipment = {
    ship_from: addr(from, process.env.SHIPSTATION_FALLBACK_PHONE || '0000000000'),
    ship_to: addr(to, process.env.SHIPSTATION_FALLBACK_PHONE || '0000000000'),
    confirmation: 'signature',
    insurance_provider: 'parcelguard',
    packages: [pkg(parcel, insuredCents)]
  };

  // Re-rate with the real addresses, then buy the chosen rate.
  const ids = await getCarrierIds();
  const rated = await ss('POST', '/v1/rates', { rate_options: { carrier_ids: ids }, shipment });
  const rate = pickRate(rated.rate_response?.rates ?? [], preferredService);
  if (!rate) {
    const why = (rated.rate_response?.errors ?? []).map((e: any) => e.message).join(' ');
    throw new Error(`No shipping service available for these addresses. ${why}`.trim());
  }
  const label = await ss('POST', `/v1/labels/rates/${rate.objectId}`, { label_format: 'pdf', label_layout: '4x6' });
  return {
    shipmentId: label.shipment_id,
    transactionId: label.label_id,
    trackingNumber: label.tracking_number,
    trackingUrl: null,
    labelUrl: label.label_download?.pdf ?? label.label_download?.href,
    carrier: String(label.carrier_code ?? rate.carrier).replace(/_.*$/, '').replace('stamps', 'usps').toLowerCase(),
    serviceToken: label.service_code ?? rate.serviceToken,
    costCents: cents(label.shipment_cost) + cents(label.insurance_cost)
  };
}

/** TEMPORARY (preview check): the price parts of each rate for one quote. Removed before merge. */
export async function debugRates(fromZip: string, toZip: string, parcel: Parcel, insuredCents: number, insurance = 'parcelguard') {
  const [ids, from, to] = await Promise.all([getCarrierIds(), placeFor(fromZip), placeFor(toZip)]);
  const res = await ss('POST', '/v1/rates', {
    rate_options: { carrier_ids: ids },
    shipment: {
      validate_address: 'no_validation',
      ship_from: { name: 'Seller', phone: '0000000000', address_line1: 'Address', city_locality: from.city, state_province: from.state, postal_code: fromZip, country_code: 'US', address_residential_indicator: 'yes' },
      ship_to: { name: 'Buyer', phone: '0000000000', address_line1: 'Address', city_locality: to.city, state_province: to.state, postal_code: toZip, country_code: 'US', address_residential_indicator: 'yes' },
      confirmation: 'signature',
      insurance_provider: insurance,
      packages: [pkg(parcel, insuredCents)]
    }
  });
  return (res.rate_response?.rates ?? [])
    .filter((r: any) => [...OFFERED, ...FALLBACK].includes(r.service_code))
    .map((r: any) => ({ service: r.service_code, shipping: r.shipping_amount?.amount, insurance: r.insurance_amount?.amount, confirmation: r.confirmation_amount?.amount, other: r.other_amount?.amount, days: r.delivery_days }));
}
