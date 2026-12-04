import type { AccountAddress } from '@/hooks/useAccount';
import type { RegionOption, ShippingRate } from '@/hooks/useShipping';

export interface CheckoutCourierOption {
  id: string;
  courierCode: string;
  courierService: string;
  name: string;
  etd: string;
  price: number;
  description: string;
}

export function normalizeCityKeyword(cityName: string): string {
  return cityName.replace(/^(kota|kabupaten|kab\.?)\s+/i, '').trim();
}

export function pickBestRegionMatch(options: RegionOption[], addr: AccountAddress): RegionOption {
  const postal = (addr.postalCode || '').trim();
  const sub = (addr.subdistrict || '').trim().toLowerCase();
  const cityKey = normalizeCityKeyword(addr.city || '').toLowerCase();

  if (postal) {
    const byPostal = options.find((r) => (r.postalCode || '').trim() === postal);
    if (byPostal) return byPostal;
  }
  if (sub && cityKey) {
    const byBoth = options.find(
      (r) =>
        (r.districtName.toLowerCase().includes(sub) || r.searchLabel.toLowerCase().includes(sub)) &&
        (r.cityName.toLowerCase().includes(cityKey) || r.searchLabel.toLowerCase().includes(cityKey))
    );
    if (byBoth) return byBoth;
  }
  if (sub) {
    const bySub = options.find(
      (r) => r.districtName.toLowerCase().includes(sub) || r.searchLabel.toLowerCase().includes(sub)
    );
    if (bySub) return bySub;
  }
  if (cityKey) {
    const byCity = options.find(
      (r) => r.cityName.toLowerCase().includes(cityKey) || r.searchLabel.toLowerCase().includes(cityKey)
    );
    if (byCity) return byCity;
  }
  return options[0];
}

export function mapShippingRatesToCouriers(
  rates: ShippingRate[] | undefined,
  origin?: string
): CheckoutCourierOption[] {
  const apiRates = (rates || []).map((r) => ({
    id: `${r.courierCode}-${r.service}`.toLowerCase().replace(/\s+/g, '-'),
    courierCode: r.courierCode,
    courierService: r.service,
    name: `${r.courierName} (${r.service})`,
    etd: r.etd || '1-3 business days',
    price: r.cost,
    description: r.description || `Shipped from ${origin || 'Malang City'}`,
  }));

  return [
    ...apiRates,
    {
      id: 'pickup',
      courierCode: 'pickup',
      courierService: 'SELF_PICKUP',
      name: 'Self Pick-up at Boutique',
      etd: 'Ready in 1 hour',
      price: 0,
      description: 'BabyShalls Boutique, Citraland Puncak Tidar Blok HH-26 Malang',
    },
  ];
}
