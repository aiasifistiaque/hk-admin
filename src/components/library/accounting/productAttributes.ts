import { useCallback, useMemo } from 'react';
import { useGetAllQuery, useUpdateByIdMutation } from '@/components/library/store';

/**
 * The company's product attributes (Colour, Size, …), kept on the one accounting-settings document under
 * `productAttributes.list` and edited on Tools → Product Settings (/product-settings), or added straight from the
 * product form. The product form picks its variant attributes and their values from this list.
 *
 * - `ownImages`: at most one attribute; each of its values (Red, Blue …) carries its own pictures on a product, shared
 *   by every variant with that value.
 * - `isDefault`: a new product that has variants starts with these attributes already added (the others can be added).
 */
export type ProductAttribute = { name: string; values: string[]; ownImages: boolean; isDefault: boolean };

export const cleanValues = (values: string[]) => {
	const out: string[] = [];
	for (const v of values.map(x => String(x).trim()).filter(Boolean)) if (!out.some(o => o.toLowerCase() === v.toLowerCase())) out.push(v);
	return out;
};

export const normaliseAttributes = (list: any): ProductAttribute[] => {
	const out: ProductAttribute[] = [];
	let imagesTaken = false;
	for (const a of Array.isArray(list) ? list : []) {
		const name = String(a?.name || '').trim();
		if (!name || out.some(x => x.name.toLowerCase() === name.toLowerCase())) continue;
		const ownImages = !!a?.ownImages && !imagesTaken;
		if (ownImages) imagesTaken = true;
		out.push({ name, values: cleanValues(a?.values || []), ownImages, isDefault: !!a?.isDefault });
	}
	return out;
};

/** The attributes a new product with variants starts with. */
export const defaultAttributes = (list: ProductAttribute[]) => list.filter(a => a.isDefault);

export const useProductAttributes = () => {
	const q = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const doc: any = (q.data?.doc as any[])?.[0];
	const list = useMemo(() => normaliseAttributes(doc?.productAttributes?.list), [doc]);
	return { list, doc, isLoading: q.isLoading, isFetching: q.isFetching };
};

/** Saves the whole list (the backend replaces it as one). Resolves to an error message, or '' when it saved. */
export const useSaveProductAttributes = (doc: any) => {
	const [update, { isLoading }] = useUpdateByIdMutation();
	const save = useCallback(
		async (list: ProductAttribute[]) => {
			const res: any = await update({
				path: 'accounting-settings',
				id: doc?._id || 'one',
				body: { productAttributes: { list: normaliseAttributes(list) } },
			});
			return res?.error ? res.error?.data?.message || 'Couldn’t save the attributes' : '';
		},
		[update, doc?._id]
	);
	return { save, saving: isLoading };
};
