'use client';

import { Suspense } from 'react';
import AccountingSettingsPage from '@/components/library/accounting/AccountingSettingsPage';

const Page = () => (
	<Suspense>
		<AccountingSettingsPage />
	</Suspense>
);

export default Page;
