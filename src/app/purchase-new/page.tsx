'use client';

import Worksheet from '@/components/library/accounting/Worksheet';

/** Mint Accounting's Make Purchase (DiziCashier's /purchases/create): the worksheet, in Mint's look. */
export default function Page() {
	return <Worksheet mode='purchase' />;
}
