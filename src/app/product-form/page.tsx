'use client';

import { Suspense } from 'react';
import ProductForm from '@/components/library/accounting/ProductForm';

/** Add a product or service, with its variants and opening stock. */
export default function Page() {
	return (
		<Suspense>
			<ProductForm />
		</Suspense>
	);
}
