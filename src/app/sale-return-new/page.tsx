'use client';

import { Suspense } from 'react';
import ReturnPage from '@/components/library/accounting/ReturnPage';

const Page = () => (
	<Suspense fallback={null}>
		<ReturnPage mode='sale' />
	</Suspense>
);

export default Page;
