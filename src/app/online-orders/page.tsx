'use client';

import { Suspense } from 'react';
import OnlineOrders from '@/components/library/accounting/OnlineOrders';

const Page = () => (
	<Suspense fallback={null}>
		<OnlineOrders />
	</Suspense>
);

export default Page;
