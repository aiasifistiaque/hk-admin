'use client';

import { useParams } from 'next/navigation';
import Worksheet from '@/components/library/accounting/Worksheet';

/** A sale's Edit (DiziCashier's /sales/edit/<id>): the Make Sale worksheet with the sale loaded. */
export default function Page() {
	const { id } = useParams<{ id: string }>();
	return (
		<Worksheet
			mode='sale'
			id={id}
		/>
	);
}
