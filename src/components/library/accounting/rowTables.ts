/**
 * Line items drawn as DiziCashier draws them: one table, a row per item, typed
 * in place — the record picked in the first column (an expense, a product),
 * then the numbers, a bin per row, the totals and "+ Add" under it.
 *
 * Every list in the books blueprint keeps its pick as a pair of text fields —
 * the record's id and its name (`product` + `productName`, `account` +
 * `accountName`, `paymentMethod` + `methodName`). The table shows the pair as
 * one picker and fills both; a pick also fills the row's prices and stock from
 * the product, as DiziCashier does.
 *
 * specForm (formSpecs.ts) puts `section.rowTable` on each list of an
 * accounting form; VSectionDataArray draws RowTable.tsx when it is there.
 */

export type RowPick = {
	/** The row's field holding the picked record's id, and the one holding its name. */
	key: string;
	nameKey: string;
	/** Where the records come from (a route) and which of them are offered. */
	model: string;
	filters?: { field: string; value: string | string[] }[];
	/** The picked record's values copied into the row: row field → record field. */
	fill?: Record<string, string>;
};

export type RowTableSpec = {
	pick: RowPick;
	/** Row fields not drawn (worked out by the books, never typed). */
	hide?: string[];
	/** DiziCashier's column words, by field key. */
	labels?: Record<string, string>;
	/** Row fields that start at this value in a new row. */
	start?: Record<string, number>;
	/** Columns added up under the table. */
	sums?: string[];
};

const MODELS: Record<string, string> = { product: 'products', account: 'accounts', paymentMethod: 'payment-methods' };
const NAME_KEYS: Record<string, string> = { paymentMethod: 'methodName' };

/** Copied from a picked product, by the kind of form: what it sells at, or buys at. */
const SELLS = { price: 'sellingPrice', unitCost: 'avgCost', availableQty: 'inStock', warranty: 'warranty' };
const BUYS = { price: 'buyingPrice', sellingPrice: 'sellingPrice', unitCost: 'avgCost', availableQty: 'inStock' };
const STOCK = { availableQty: 'inStock', newQty: 'inStock', unitCost: 'avgCost' };
const BUYING_ROUTES = ['purchases', 'purchase-orders', 'purchase-returns'];
const STOCK_ROUTES = ['stock-adjustments', 'stock-transfers', 'productions', 'production-templates'];

/** Per form and list, what differs from the defaults. */
const OVERRIDES: Record<string, Record<string, Omit<Partial<RowTableSpec>, 'pick'> & { pick?: Partial<RowPick> }>> = {
	expenses: { items: { pick: { filters: [{ field: 'type', value: 'expense' }] }, labels: { accountName: 'Expense' } } },
	incomes: { items: { pick: { filters: [{ field: 'type', value: 'income' }] }, labels: { accountName: 'Incomes' } } },
	vouchers: { lines: { labels: { accountName: 'Accounts', debit: 'Dr', credit: 'Cr' }, sums: ['debit', 'credit'] } },
	purchases: { payments: { pick: { filters: [{ field: 'group', value: ['cash', 'bank', 'mobile_bank'] }] }, labels: { accountName: 'Paid from' } } },
	sales: { items: { hide: ['unitCost'] } },
};

/** The row table for one list of a form, or nothing when its rows have no pick pair. */
export const rowTableOf = (route: string, field: any): RowTableSpec | undefined => {
	const subs: any[] = field?.section?.dataModel || [];
	const names = new Set(subs.map(s => s?.name));
	const key = Object.keys(MODELS).find(k => names.has(k) && names.has(NAME_KEYS[k] || `${k}Name`));
	if (!key) return undefined;
	const extra = OVERRIDES[route]?.[field.name] || {};
	const fill = key !== 'product' ? undefined : BUYING_ROUTES.includes(route) ? BUYS : STOCK_ROUTES.includes(route) ? STOCK : SELLS;
	const sums = ['total', 'amount', 'debit', 'credit'].filter(k => names.has(k));
	return {
		...extra,
		pick: { key, nameKey: NAME_KEYS[key] || `${key}Name`, model: MODELS[key], fill, ...extra.pick },
		start: names.has('quantity') ? { quantity: 1 } : undefined,
		sums: extra.sums || (sums.includes('total') ? ['total'] : sums.slice(0, 1)),
	};
};
