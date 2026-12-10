/**
 * Helpers shared by Mint Accounting's three product tools (DiziCashier's Products/ Services menu): Change Products
 * Price, Import Products and Print Barcode/ Serial No. A product keeps one `taxInclusive` switch for both its prices
 * and a tax category (`percentage`) per side; DiziCashier shows and edits prices "+ Tax", so these turn one into the
 * other.
 */

export const num = (v: any) => {
	const n = typeof v === 'string' ? Number(v.replace(/,/g, '').trim()) : Number(v);
	return Number.isFinite(n) ? n : 0;
};

export const idOf = (v: any): string => (v && typeof v === 'object' ? String(v._id || '') : String(v || ''));

/** Two decimals, no trailing zeros: 256, 287.5, 99.99. */
export const round2 = (n: number) => Math.round(n * 100) / 100;

export const money = (n: any) => num(n).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Tax category id → percentage. */
export const rateMap = (taxes: any[] | undefined) => {
	const out = new Map<string, number>();
	for (const t of taxes || []) out.set(String(t._id), num(t.percentage));
	return out;
};

export const rateOf = (product: any, side: 'selling' | 'buying', rates: Map<string, number>) => {
	const tax = product?.[side === 'selling' ? 'sellingTax' : 'buyingTax'];
	if (tax && typeof tax === 'object' && tax.percentage != null) return num(tax.percentage);
	return rates.get(idOf(tax)) || 0;
};

/** A product's price with its tax added (as it stands when the price already includes the tax). */
export const priceWithTax = (product: any, rates: Map<string, number>, side: 'selling' | 'buying' = 'selling') => {
	const price = num(product?.[side === 'selling' ? 'sellingPrice' : 'buyingPrice']);
	if (product?.taxInclusive) return round2(price);
	return round2(price * (1 + rateOf(product, side, rates) / 100));
};

/** The price to store for a "+ Tax" figure typed in: taken back out of the tax unless prices include it. */
export const priceFromWithTax = (product: any, withTax: number, rates: Map<string, number>, side: 'selling' | 'buying' = 'selling') => {
	if (product?.taxInclusive) return round2(withTax);
	const rate = rateOf(product, side, rates);
	return rate ? Math.round((withTax / (1 + rate / 100)) * 10000) / 10000 : round2(withTax);
};

/** The unit's short name, for "12 pcs." */
export const unitOf = (product: any) => (product?.unit && typeof product.unit === 'object' ? product.unit.symbol || product.unit.name || '' : '');
