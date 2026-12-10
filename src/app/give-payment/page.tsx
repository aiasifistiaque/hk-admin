'use client';

import { Suspense } from 'react';
import PaymentPage from '@/components/library/accounting/PaymentPage';

const Page = () => (
	<Suspense fallback={null}>
		<PaymentPage mode='give' />
	</Suspense>
);

export default Page;
