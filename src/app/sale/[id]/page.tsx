'use client';

import { use } from 'react';
import OrderDetail from '@/components/library/accounting/OrderDetail';

const Page = ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = use(params);
	return <OrderDetail id={id} />;
};

export default Page;
