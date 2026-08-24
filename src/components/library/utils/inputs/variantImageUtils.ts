/**
 * Older records stored variant images double-nested ([[url, ...]]) because the
 * variant generator wrapped the product gallery in an extra array. Flatten on
 * read so existing products still render, and always write back flat.
 */
export const normalizeImages = (images: any): string[] =>
	([] as any[])
		.concat(images || [])
		.flat(Infinity)
		.filter((img: any) => typeof img === 'string' && img.trim() !== '');

/**
 * Applies one VImageArray change to a variant's image list. VImageArray calls
 * onChange(payload, action) where action is 'reorder' (payload is the new
 * array), 'delete' (payload is the url to drop), or undefined (payload is a
 * newly uploaded url to append).
 */
export const applyVariantImageChange = (
	currentImages: any,
	payload: any,
	action?: string
): string[] => {
	const current = normalizeImages(currentImages);

	if (action === 'reorder') return normalizeImages(payload);
	if (action === 'delete') return current.filter(img => img !== payload);
	if (typeof payload !== 'string' || payload.trim() === '') return current;
	return current.includes(payload) ? current : [...current, payload];
};
