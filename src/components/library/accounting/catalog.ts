import { useMemo } from 'react';
import { useGetAllQuery } from '@/components/library/store';
import { idOf, num } from './productTools';

/**
 * HK products as the panel's product screens read them (HK-23 / HK-24): one row per product with its variants, each
 * variant with its image, colour / size and the stock it holds in every warehouse. Variants stay embedded in the item
 * (D11); the stock comes from the Stocks rows (item x variant x warehouse, with the weighted average cost the books
 * keep), so it matches what the stock list and the sale / purchase pickers show.
 */

export type WarehouseQty = { warehouse: string; name: string; qty: number; avgCost: number };

export type VariantRow = {
	key: string;
	/** The variant's own id; null for the one "default" row of a product with no variants. */
	id: string | null;
	item: string;
	name: string;
	colour: string;
	size: string;
	sku: string;
	barcode: string;
	price: number;
	buyPrice: number;
	image: string;
	images: string[];
	inStock: number;
	avgCost: number;
	value: number;
	byWarehouse: WarehouseQty[];
	raw?: any;
};

export type ProductRow = {
	_id: string;
	name: string;
	code: string;
	barcode: string;
	sku: string;
	kind: 'product' | 'service';
	image: string;
	categories: string[];
	price: number;
	buyPrice: number;
	saleTax: string;
	status: string;
	hasVariant: boolean;
	unit: string;
	inStock: number;
	variants: VariantRow[];
	raw: any;
};

/** Older records stored a variant's images double-nested; flatten on read. */
export const flatImages = (images: any): string[] =>
	([] as any[])
		.concat(images || [])
		.flat(Infinity)
		.filter((x: any) => typeof x === 'string' && x.trim() !== '');

const attr = (v: any, re: RegExp): string => {
	const list: any[] = Array.isArray(v?.attributes) ? v.attributes : [];
	const hit = list.find(a => re.test(String(a?.label || '')));
	return hit ? String(hit.value ?? '') : '';
};

export const colourOf = (v: any): string => attr(v, /colou?r/i) || String(v?.color || '');
export const sizeOf = (v: any): string => attr(v, /size/i) || String(v?.size || '');

/** "Red / M", or the variant's own name when it has neither attribute. */
export const variantLabel = (v: { colour: string; size: string; name: string }): string => {
	const parts = [v.colour, v.size].filter(Boolean);
	return parts.length ? parts.join(' / ') : v.name;
};

type StockDoc = any;

/** Every Stocks row, as the lists below read them. */
export const useStockDocs = (): { docs: StockDoc[]; isLoading: boolean; isError: boolean; refetch: () => void } => {
	const q = useGetAllQuery({ path: 'stocks', limit: 5000, sort: 'createdAt' });
	return { docs: (q.data?.doc as StockDoc[]) || [], isLoading: q.isLoading, isError: q.isError, refetch: q.refetch };
};

/** Stock grouped by `<item>:<variant|-->`. */
export const groupStock = (docs: StockDoc[]): Map<string, WarehouseQty[]> => {
	const out = new Map<string, WarehouseQty[]>();
	for (const s of docs) {
		const key = `${idOf(s.item)}:${s.variant ? idOf(s.variant) : '-'}`;
		const cost = num(s.avgCost) || num(s.variantBuyPrice);
		const list = out.get(key) || [];
		list.push({ warehouse: idOf(s.warehouse), name: s.warehouse?.name || '', qty: num(s.quantity), avgCost: cost });
		out.set(key, list);
	}
	return out;
};

const sumQty = (rows: WarehouseQty[]) => rows.reduce((t, r) => t + r.qty, 0);
const avgOf = (rows: WarehouseQty[], fallback: number) => {
	const q = rows.reduce((t, r) => t + (r.qty > 0 ? r.qty : 0), 0);
	if (!q) return rows.find(r => r.avgCost)?.avgCost ?? fallback;
	return rows.reduce((t, r) => t + (r.qty > 0 ? r.qty * r.avgCost : 0), 0) / q;
};

/** One item (as the items list returns it) with its variants and the stock each holds. */
export const toProduct = (it: any, stock: Map<string, WarehouseQty[]>): ProductRow => {
	const itemId = idOf(it._id);
	const hasVariant = !!(it.hasVariant && Array.isArray(it.variant) && it.variant.length);
	const own = (it.images?.length ? flatImages(it.images)[0] : '') || it.image || '';
	const variants: VariantRow[] = hasVariant
		? it.variant.map((v: any) => {
				const wh = stock.get(`${itemId}:${idOf(v._id)}`) || [];
				const images = flatImages(v.images);
				const buyPrice = num(v.buyPrice ?? it.buyPrice);
				const avgCost = avgOf(wh, buyPrice);
				const inStock = sumQty(wh);
				return {
					key: `${itemId}:${idOf(v._id)}`,
					id: idOf(v._id),
					item: itemId,
					name: String(v.prodName || v.name || ''),
					colour: colourOf(v),
					size: sizeOf(v),
					sku: v.sku || '',
					barcode: v.barcode || '',
					price: num(v.price ?? it.price),
					buyPrice,
					image: images[0] || own,
					images,
					inStock,
					avgCost,
					value: inStock * avgCost,
					byWarehouse: wh,
					raw: v,
				};
		  })
		: (() => {
				const wh = stock.get(`${itemId}:-`) || [];
				const buyPrice = num(it.buyPrice);
				const avgCost = avgOf(wh, buyPrice);
				const inStock = sumQty(wh);
				return [
					{
						key: `${itemId}:-`,
						id: null,
						item: itemId,
						name: it.name || '',
						colour: '',
						size: '',
						sku: it.sku || '',
						barcode: it.barcode || it.code || '',
						price: num(it.price),
						buyPrice,
						image: own,
						images: flatImages(it.images),
						inStock,
						avgCost,
						value: inStock * avgCost,
						byWarehouse: wh,
					},
				];
		  })();
	return {
		_id: itemId,
		name: it.name || '',
		code: it.code || '',
		barcode: it.barcode || '',
		sku: it.sku || '',
		kind: it.kind === 'service' ? 'service' : 'product',
		image: own,
		categories: ((it.categories || []) as any[]).map(idOf),
		price: num(it.price),
		buyPrice: num(it.buyPrice),
		saleTax: idOf(it.saleTax),
		status: it.status || '',
		hasVariant,
		unit: idOf(it.unit),
		inStock: variants.reduce((t, v) => t + v.inStock, 0),
		variants: hasVariant ? variants : [],
		raw: it,
	};
};

/** The products of a page of items, with their stock. */
export const useProducts = (items: any[] | undefined) => {
	const stock = useStockDocs();
	const grouped = useMemo(() => groupStock(stock.docs), [stock.docs]);
	const rows = useMemo(() => (items || []).map(it => toProduct(it, grouped)), [items, grouped]);
	return { rows, stock, grouped };
};

/** "Show on site" is the item's status (D10): on = published, off = draft; archived stays as it is until switched on. */
export const isOnSite = (status: string) => status === 'published';
export const statusFor = (on: boolean) => (on ? 'published' : 'draft');
