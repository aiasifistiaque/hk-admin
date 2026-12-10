'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Center, Flex, Spinner, Text } from '@chakra-ui/react';
import { Printer } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useGetAllQuery, useGetByIdQuery, useGetSelfQuery } from '@/components/library/store';
import { invoiceHtml, InvoiceLayout, toPrintSale } from '@/components/library/accounting/invoicePrint';
import { idOf, unitOf } from '@/components/library/accounting/productTools';

/**
 * A sale's invoice (DiziCashier's /UI/Invoice, opened in a new tab by a sale's Print): A4 or thermal by the books'
 * Invoice → Layout setting. It prints itself once it has drawn, as DiziCashier's does; Print prints it again.
 */
export default function Page() {
	const { id } = useParams<{ id: string }>();
	const sale = useGetByIdQuery({ path: 'sales', id }, { skip: !id });
	const customerId = idOf(sale.data?.customer);
	const trader = useGetByIdQuery({ path: 'customers', id: customerId }, { skip: !customerId });
	const productIds = useMemo(() => [...new Set(((sale.data?.items || []) as any[]).map(it => idOf(it._id)).filter(Boolean))], [sale.data]);
	const products = useGetAllQuery(
		{ path: 'items', limit: 1000, filters: { _id_in: productIds.join(',') } },
		{ skip: !productIds.length }
	);
	const settings = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const org = useGetAllQuery({ path: 'organizations', limit: 1 });
	const self = useGetSelfQuery({});
	const frame = useRef<HTMLIFrameElement>(null);
	const [printed, setPrinted] = useState(false);

	const layout: InvoiceLayout = (['a4', '80mm', '58mm'] as const).includes(settings.data?.doc?.[0]?.invoice?.layout)
		? settings.data.doc[0].invoice.layout
		: 'a4';
	const loading = sale.isLoading || trader.isLoading || products.isLoading || settings.isLoading || org.isLoading;

	const html = useMemo(() => {
		if (!sale.data?._id || loading) return '';
		const units = new Map<string, string>();
		for (const p of (products.data?.doc || []) as any[]) units.set(String(p._id), unitOf(p));
		const company = org.data?.doc?.[0] || {};
		const t = trader.data || sale.data.customer || {};
		return invoiceHtml(
			toPrintSale(sale.data),
			{
				company: company.name || '',
				logo: company.logo || '',
				customer: { name: t.name, address: sale.data.address || t.addresses?.[0]?.address || t.address, contactNo: sale.data.phone || t.phone },
				units,
				preparedBy: sale.data.createdBy?.name || self.data?.name || '',
			},
			layout
		);
	}, [sale.data, trader.data, products.data, org.data, self.data, layout, loading]);

	useEffect(() => {
		if (html) document.title = `Invoice ${sale.data?.invoice || ''}`;
	}, [html, sale.data?.invoice]);

	const print = () => frame.current?.contentWindow?.print();

	if (sale.isError)
		return (
			<Center h='100vh'>
				<Text>This sale could not be loaded.</Text>
			</Center>
		);
	if (!html)
		return (
			<Center h='100vh'>
				<Spinner />
			</Center>
		);

	return (
		<Flex
			direction='column'
			h='100vh'
			bg='white'>
			<Flex
				justify='flex-end'
				p={2}
				borderBottomWidth='1px'
				borderColor='gray.200'>
				<Button
					size='sm'
					onClick={print}>
					<Printer size={16} />
					Print
				</Button>
			</Flex>
			<Box
				as='iframe'
				ref={frame as any}
				title={`Invoice ${sale.data?.invoice || ''}`}
				flex={1}
				w='full'
				border='0'
				{...({ srcDoc: html, onLoad: () => {
					if (printed) return;
					setPrinted(true);
					// Fonts (Roboto Mono on the ticket) first, then the print dialog, as DiziCashier's page does on load.
					const doc = frame.current?.contentDocument as any;
					(doc?.fonts?.ready || Promise.resolve()).then(() => setTimeout(print, 150));
				} } as any)}
			/>
		</Flex>
	);
}
