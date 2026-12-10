'use client';

import { Layout } from '@/components/library';
import AccountingDashboard from '@/components/library/accounting/AccountingDashboard';

/** HK Lifestyle's dashboard: the books' own figures (the accounting dashboard, per-admin card choices). */
export default function Home() {
	return (
		<Layout
			title='Dashboard'
			path='dashboard'>
			<AccountingDashboard />
		</Layout>
	);
}
