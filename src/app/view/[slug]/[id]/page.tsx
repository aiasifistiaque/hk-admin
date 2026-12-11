'use client';

import { useParams } from 'next/navigation';
import RecordView from '../../_components/RecordView';
import OrderDetail from '@/components/library/accounting/OrderDetail';

/** Any record's page: overview, linked-record tabs and history. See RecordView. A sale opens as the order page. */
const ViewPage = () => {
	const { id, slug }: { id: string; slug: string } = useParams();
	if (slug === 'sales') return <OrderDetail id={id} />;
	return (
		<RecordView
			slug={slug}
			id={id}
		/>
	);
};

export default ViewPage;
