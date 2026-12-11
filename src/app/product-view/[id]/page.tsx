'use client';

import { useParams } from 'next/navigation';
import ProductDetail from '@/components/library/accounting/ProductDetail';

/** One product (or service): its details, and its variants with their stock in a tab of their own. */
export default function Page() {
	const { id } = useParams<{ id: string }>();
	return <ProductDetail id={id} />;
}
