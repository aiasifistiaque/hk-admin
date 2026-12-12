import { useMemo } from 'react';
import { useGetAllQuery } from '@/components/library/store';

/**
 * The company's product attributes (Colour, Size, …), kept on the one accounting-settings document under
 * `productAttributes.list` and edited in Settings → Product Attributes. The product form picks its variant attributes
 * and their values from this list. At most one attribute has `ownImages`: each of its values (Red, Blue …) carries its
 * own pictures on a product, shared by every variant with that value.
 */
export type ProductAttribute = { name: string; values: string[]; ownImages: boolean };

export const cleanValues = (values: string[]) => [...new Set(values.map(v => String(v).trim()).filter(Boolean))];

export const normaliseAttributes = (list: any): ProductAttribute[] => {
	const out: ProductAttribute[] = [];
	let imagesTaken = false;
	for (const a of Array.isArray(list) ? list : []) {
		const name = String(a?.name || '').trim();
		if (!name || out.some(x => x.name.toLowerCase() === name.toLowerCase())) continue;
		const ownImages = !!a?.ownImages && !imagesTaken;
		if (ownImages) imagesTaken = true;
		out.push({ name, values: cleanValues(a?.values || []), ownImages });
	}
	return out;
};

export const useProductAttributes = () => {
	const q = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const doc: any = (q.data?.doc as any[])?.[0];
	const list = useMemo(() => normaliseAttributes(doc?.productAttributes?.list), [doc]);
	return { list, doc, isLoading: q.isLoading, isFetching: q.isFetching };
};
