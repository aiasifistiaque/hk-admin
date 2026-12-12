'use client';

import { Suspense } from 'react';
import ExchangePage from '@/components/library/accounting/ExchangePage';

const Page = () => (
	<Suspense fallback={null}>
		<ExchangePage />
	</Suspense>
);

export default Page;
