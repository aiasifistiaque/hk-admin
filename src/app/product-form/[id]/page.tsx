'use client';

import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import ProductForm from '@/components/library/accounting/ProductForm';

/** Edit a product or service. */
export default function Page() {
	const { id } = useParams<{ id: string }>();
	return (
		<Suspense>
			<ProductForm id={id} />
		</Suspense>
	);
}
