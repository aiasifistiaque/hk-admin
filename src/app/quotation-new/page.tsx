'use client';

import Worksheet from '@/components/library/accounting/Worksheet';

/** Make Quotation (/quotations/new): the sale worksheet without payments, shipping or stock. */
export default function Page() {
	return <Worksheet mode='quotation' />;
}
