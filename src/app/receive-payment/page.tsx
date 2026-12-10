'use client';

import { Suspense } from 'react';
import PaymentPage from '@/components/library/accounting/PaymentPage';

const Page = () => (
	<Suspense fallback={null}>
		<PaymentPage mode='receive' />
	</Suspense>
);

export default Page;
