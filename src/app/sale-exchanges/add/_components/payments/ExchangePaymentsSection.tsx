'use client';

import React, { FC, useEffect } from 'react';
import { Box, Button, Flex, Text, Badge, useColorModeValue } from '@chakra-ui/react';
import { useGetAllQuery } from '@/components/library';
import { PaymentEntry } from './types';
import { PaymentMethodRow } from './PaymentMethodRow';

type ExchangePaymentsSectionProps = {
	payments: PaymentEntry[];
	onUpdate: (id: string, key: keyof PaymentEntry, value: any) => void;
	onAdd: () => void;
	onRemove: (id: string) => void;
	totalPaymentAmount: number;
	isCustomerOwes: boolean;
};

export const ExchangePaymentsSection: FC<ExchangePaymentsSectionProps> = ({
	payments,
	onUpdate,
	onAdd,
	onRemove,
	totalPaymentAmount,
	isCustomerOwes,
}) => {
	const bg = useColorModeValue('white', 'gray.800');
	const borderColor = useColorModeValue('gray.200', 'gray.700');
	const badgeColorScheme = isCustomerOwes ? 'teal' : 'orange';

	const { data: cashData, isLoading: loadingCash } = useGetAllQuery({
		path: 'assets',
		limit: '100',
		filters: { category: 'cash' },
	});
	const { data: bankData, isLoading: loadingBank } = useGetAllQuery({
		path: 'assets',
		limit: '100',
		filters: { category: 'bank' },
	});
	const { data: mfsData, isLoading: loadingMfs } = useGetAllQuery({
		path: 'assets',
		limit: '100',
		filters: { category: 'mfs' },
	});

	useEffect(() => {
		const cashDefault = cashData?.doc?.[0]?._id;
		if (cashDefault && !payments[0]?.account) onUpdate(payments[0].id, 'account', cashDefault);
	}, [cashData]);

	const getAccountsForMethod = (method: string) => {
		if (method === 'cash') return cashData?.doc || [];
		if (method === 'bank') return bankData?.doc || [];
		return mfsData?.doc || [];
	};

	const getLoadingForMethod = (method: string) => {
		if (method === 'cash') return loadingCash;
		if (method === 'bank') return loadingBank;
		return loadingMfs;
	};

	return (
		<Box bg={bg} p={5} borderRadius='md' border='1px solid' borderColor={borderColor} shadow='sm' mb={4}>
			<Badge variant='outline' colorScheme={badgeColorScheme} px={2.5} py={0.5} borderRadius='md' mb={3}>
				{isCustomerOwes ? 'Payments' : 'Refund Payment'}
			</Badge>

			{payments.map(entry => (
				<PaymentMethodRow
					key={entry.id}
					entry={entry}
					onUpdate={onUpdate}
					onRemove={onRemove}
					accounts={getAccountsForMethod(entry.method)}
					isLoading={getLoadingForMethod(entry.method)}
					methodLabel={entry.method === 'cash' ? 'Cash' : entry.method === 'bank' ? 'Bank' : 'Mobile Banking'}
					placeholderAccount={entry.method === 'cash' ? 'Select Account' : 'Deposit To'}
				/>
			))}

			<Flex justify='space-between' align='center' mt={3} pt={2} borderTop='1px dashed' borderColor={borderColor}>
				<Button size='xs' colorScheme='teal' variant='outline' onClick={onAdd}>
					+ Add Payment
				</Button>
				<Flex align='center' gap={2}>
					<Text fontSize='sm' color='gray.500'>Total Amount(৳):</Text>
					<Text fontSize='md' fontWeight='bold'>৳{totalPaymentAmount.toLocaleString()}</Text>
				</Flex>
			</Flex>
		</Box>
	);
};
