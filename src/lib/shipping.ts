// Which service prices shipping and buys labels. ShipStation (its own UPS/FedEx accounts, no
// volume minimum) when SHIPSTATION_API_KEY is set, otherwise Shippo. Tracking stays on Shippo.
import 'server-only';
import * as shippo from '@/lib/shippo';
import * as shipstation from '@/lib/shipstation';

export { parcelFor, type Address, type Parcel, type Rate, type Label } from '@/lib/shippo';

const useShipStation = () => shipstation.shipstationConfigured();

/** Quotes and labels can be offered. */
export function shippingConfigured() {
  return useShipStation() || shippo.shippoConfigured();
}

export function shippingProvider(): 'shipstation' | 'shippo' {
  return useShipStation() ? 'shipstation' : 'shippo';
}

export const quoteByZip: typeof shippo.quoteByZip = (...args) =>
  useShipStation() ? shipstation.quoteByZip(...args) : shippo.quoteByZip(...args);

export const buyLabel: typeof shippo.buyLabel = (...args) =>
  useShipStation() ? shipstation.buyLabel(...args) : shippo.buyLabel(...args);
