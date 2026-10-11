'use client';

import React, { FC } from 'react';
import { Box, Table, Thead, Tbody, Tr, Th, Td } from '@chakra-ui/react';
import { Section } from '@/components/library';

type ExchangeItemsTableProps = {
	returnItems: any[];
	exchangeItems: any[];
};

export const ExchangeItemsTable: FC<ExchangeItemsTableProps> = ({ returnItems, exchangeItems }) => {
	const getItemQty = (item: any) => item?.qty || item?.quantity || 0;
	const getItemPrice = (item: any) => item?.unitPrice || item?.price || 0;
	const getItemTotal = (item: any) =>
		item?.totalPrice || item?.total || getItemQty(item) * getItemPrice(item);

	return (
		<>
			<Section heading='Items Returned'>
				<Box overflowX='auto' w='full'>
					<Table variant='simple'>
						<Thead>
							<Tr>
								<Th>Product</Th>
								<Th isNumeric>Quantity</Th>
								<Th isNumeric>Unit Price</Th>
								<Th isNumeric>Total</Th>
							</Tr>
						</Thead>
						<Tbody>
							{returnItems?.map((item: any, index: number) => (
								<Tr key={index} bg='red.50' _dark={{ bg: 'red.900' }}>
									<Td>{item.name || item.product?.name || 'N/A'}</Td>
									<Td isNumeric>{getItemQty(item)}</Td>
									<Td isNumeric>৳{Number(getItemPrice(item)).toLocaleString()}</Td>
									<Td isNumeric>৳{Number(getItemTotal(item)).toLocaleString()}</Td>
								</Tr>
							))}
						</Tbody>
					</Table>
				</Box>
			</Section>

			<Section heading='Items Given'>
				<Box overflowX='auto' w='full'>
					<Table variant='simple'>
						<Thead>
							<Tr>
								<Th>Product</Th>
								<Th isNumeric>Quantity</Th>
								<Th isNumeric>Unit Price</Th>
								<Th isNumeric>Total</Th>
							</Tr>
						</Thead>
						<Tbody>
							{exchangeItems?.map((item: any, index: number) => (
								<Tr key={index} bg='green.50' _dark={{ bg: 'green.900' }}>
									<Td>{item.name || item.product?.name || 'N/A'}</Td>
									<Td isNumeric>{getItemQty(item)}</Td>
									<Td isNumeric>৳{Number(getItemPrice(item)).toLocaleString()}</Td>
									<Td isNumeric>৳{Number(getItemTotal(item)).toLocaleString()}</Td>
								</Tr>
							))}
						</Tbody>
					</Table>
				</Box>
			</Section>
		</>
	);
};
