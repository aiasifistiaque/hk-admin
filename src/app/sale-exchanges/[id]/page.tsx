'use client';

import React from 'react';
import { Layout, useGetByIdQuery, Column, Section } from '@/components/library';
import { useParams } from 'next/navigation';
import { Text } from '@chakra-ui/react';
import { ExchangeInfoSection, ExchangeItemsTable, FinancialSummaryCard } from './_components';

const getStatusColor = (status: string) => {
	switch (status) {
		case 'completed':
			return 'green';
		case 'approved':
			return 'blue';
		case 'pending':
			return 'yellow';
		case 'rejected':
			return 'red';
		default:
			return 'gray';
	}
};

const SaleExchangeDetailPage = () => {
	const { id }: { id: string } = useParams();

	const { data, isFetching, isLoading } = useGetByIdQuery(
		{
			path: 'saleexchanges',
			id: id,
		},
		{
			skip: !id,
		},
	);

	return (
		<Layout
			path='sale-exchanges'
			isLoading={isLoading || isFetching}
			title={`Sale Exchange: ${data?.invoice || ''}`}>
			<Column gap={6} py={4}>
				<ExchangeInfoSection data={data} getStatusColor={getStatusColor} />

				<ExchangeItemsTable
					returnItems={data?.returnItems}
					exchangeItems={data?.exchangeItems}
				/>

				<FinancialSummaryCard data={data} />

				{data?.note && (
					<Section heading='Notes'>
						<Text>{data?.note}</Text>
					</Section>
				)}
			</Column>
		</Layout>
	);
};

export default SaleExchangeDetailPage;
