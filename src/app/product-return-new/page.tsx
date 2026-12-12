'use client';

import { Suspense } from 'react';
import ProductReturnPage from '@/components/library/accounting/ProductReturnPage';

const Page = () => (
	<Suspense fallback={null}>
		<ProductReturnPage />
	</Suspense>
);

export default Page;
