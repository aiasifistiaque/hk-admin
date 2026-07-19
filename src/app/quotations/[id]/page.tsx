'use client';

import React from 'react';
import {
	Layout,
	useGetByIdQuery,
	Column,
	Section,
	OrderListGrid,
	useExportMutation,
} from '@/components/library';
import { useParams } from 'next/navigation';
import { Button, Flex } from '@chakra-ui/react';
import { BasicDetails, LeftSection, QuotationItems, getQuotationTotals } from './_components';

const OrderDetailPage = () => {
	const { id }: { id: string } = useParams();

	const [trigger, result] = useExportMutation();

	const { data, isLoading } = useGetByIdQuery(
		{
			path: 'quotations',
			id: id,
		},
		{
			skip: !id,
		},
	);

	const handleExport = () => {
		trigger({
			path: 'quotations',
			body: { id: data?._id },
			type: 'invoice/dl',
		});
	};

	if (!data || isLoading) {
		return (
			<Layout
				title='Loading...'
				path='quotations'>
				...
			</Layout>
		);
	}

	const totals = getQuotationTotals(data);

	return (
		<Layout
			title={`Quotation #${data?.invoice}`}
			path='quotations'>
			<Column
				gap={{ base: 4, md: 6 }}
				pt={{ base: 2, md: 0 }}>
				<Section
					heading='Quotation Details'>
					<BasicDetails data={data} />
					<Flex>
						<Button
							size='xs'
							onClick={handleExport}
							loadingText='Preparing...'
							isLoading={result.isLoading}>
							Download Quotation
						</Button>
					</Flex>
				</Section>
				<Section
					mb={2}
					heading='Item Description'>
					<OrderListGrid>
						<Flex flexDirection='column'>
							<QuotationItems
								data={data}
							/>
						</Flex>
						<Column
							flex={1}
							gap={4}>
							<Column
								gap={2}
								flex={1}>
								<LeftSection totals={totals} />
							</Column>
						</Column>
					</OrderListGrid>
				</Section>
			</Column>
		</Layout>
	);
};

export default OrderDetailPage;
