'use client';

import { use } from 'react';
import TraderPage from '@/components/library/accounting/TraderPage';

const Page = ({ params }: { params: Promise<{ kind: string; id: string }> }) => {
	const { kind, id } = use(params);
	return <TraderPage kind={kind === 'suppliers' ? 'suppliers' : 'customers'} id={id} />;
};

export default Page;
