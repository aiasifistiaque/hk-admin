'use client';

import { useParams } from 'next/navigation';
import Worksheet from '@/components/library/accounting/Worksheet';

/** A quotation's Edit (/quotations/edit/<id>): the Make Quotation worksheet with it loaded. */
export default function Page() {
	const { id } = useParams<{ id: string }>();
	return (
		<Worksheet
			mode='quotation'
			id={id}
		/>
	);
}
