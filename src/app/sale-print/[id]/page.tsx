'use client';

import { useEffect, useState } from 'react';
import { Center, Spinner, Text } from '@chakra-ui/react';
import { useParams } from 'next/navigation';
import { useGetAllQuery } from '@/components/library/store';
import { fetchPdf, type PdfSize } from '@/components/library/accounting/pdf';

/**
 * A sale's invoice (HK-27): every Print / Save & Print opens this page in a new tab, which fetches the backend's PDF
 * (accounting/pdf/sale/:id) in the paper size chosen in Settings → Printer and shows it, so the browser's PDF viewer
 * prints it. Without a Printer setting the Invoice layout decides (A4 / 80 mm / 58 mm).
 */
export default function Page() {
	const { id } = useParams<{ id: string }>();
	const settings = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const [error, setError] = useState('');

	useEffect(() => {
		if (!id || settings.isLoading) return;
		const s: any = settings.data?.doc?.[0] || {};
		const layout = String(s.invoice?.layout || 'a4').replace('mm', '');
		const size = (['a4', '80', '58'].includes(s.printer?.sale) ? s.printer.sale : ['a4', '80', '58'].includes(layout) ? layout : 'a4') as PdfSize;
		fetchPdf('sale', id, { size })
			.then(url => window.location.replace(url))
			.catch(e => setError(e?.message || 'The invoice could not be made'));
	}, [id, settings.isLoading, settings.data]);

	return (
		<Center minH='60vh' flexDir='column' gap={3}>
			{error ? <Text color='red.500'>{error}</Text> : <Spinner />}
		</Center>
	);
}
