'use client';

import React, { FC } from 'react';
import { Grid, GridItem, Text, Badge } from '@chakra-ui/react';
import { Section, Label } from '@/components/library';

type ExchangeInfoSectionProps = {
	data: any;
	getStatusColor: (status: string) => string;
};

export const ExchangeInfoSection: FC<ExchangeInfoSectionProps> = ({ data, getStatusColor }) => {
	return (
		<>
			<Section heading='Exchange Information'>
				<Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={4} w='full'>
					<GridItem>
						<Label>Exchange Invoice</Label>
						<Text fontWeight='bold'>{data?.invoice}</Text>
					</GridItem>
					<GridItem>
						<Label>Original Sale Invoice</Label>
						<Text>{data?.saleInvoice}</Text>
					</GridItem>
					<GridItem>
						<Label>Status</Label>
						<Badge colorScheme={getStatusColor(data?.status)}>{data?.status}</Badge>
					</GridItem>
					<GridItem>
						<Label>Customer</Label>
						<Text>{data?.customer?.name || 'N/A'}</Text>
					</GridItem>
					<GridItem>
						<Label>Exchange Date</Label>
						<Text>
							{data?.exchangeDate ? new Date(data.exchangeDate).toLocaleDateString() : 'N/A'}
						</Text>
					</GridItem>
					<GridItem>
						<Label>Warehouse</Label>
						<Text>{data?.warehouse?.name || 'N/A'}</Text>
					</GridItem>
				</Grid>
			</Section>

			<Section heading='Exchange Details'>
				<Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={4} w='full'>
					<GridItem>
						<Label>Reason</Label>
						<Text textTransform='capitalize'>{data?.reason?.replace(/-/g, ' ') || 'N/A'}</Text>
					</GridItem>
					<GridItem>
						<Label>Item Condition</Label>
						<Text textTransform='capitalize'>{data?.condition || 'N/A'}</Text>
					</GridItem>
					{data?.reasonNote && (
						<GridItem colSpan={{ base: 1, md: 3 }}>
							<Label>Reason Note</Label>
							<Text>{data?.reasonNote}</Text>
						</GridItem>
					)}
				</Grid>
			</Section>
		</>
	);
};
