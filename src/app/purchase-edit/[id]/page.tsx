'use client';

import { useParams } from 'next/navigation';
import Worksheet from '@/components/library/accounting/Worksheet';

/** A purchase's Edit (DiziCashier's /purchases/edit/<id>): the Make Purchase worksheet with the purchase loaded. */
export default function Page() {
	const { id } = useParams<{ id: string }>();
	return (
		<Worksheet
			mode='purchase'
			id={id}
		/>
	);
}
