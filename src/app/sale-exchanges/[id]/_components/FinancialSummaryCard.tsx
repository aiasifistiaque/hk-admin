'use client';

import React, { FC } from 'react';
import { Card, CardBody, Flex, Text, Divider, Badge, Box } from '@chakra-ui/react';
import { Section } from '@/components/library';

type FinancialSummaryCardProps = {
	data: any;
};

export const FinancialSummaryCard: FC<FinancialSummaryCardProps> = ({ data }) => {
	const customerOwes = Number(data?.priceDifference || 0) > 0;
	const returnTotal = Number(data?.returnTotal || 0);
	const exchangeTotal = Number(data?.exchangeTotal || 0);
	const priceDiff = Math.abs(Number(data?.priceDifference || 0));
	const amountPaid = Number(data?.amountPaid || 0);
	const amountRefunded = Number(data?.amountRefunded || 0);

	const dueAmount =
		data?.dueAmount !== undefined
			? Number(data?.dueAmount)
			: customerOwes
			? Math.max(0, priceDiff - amountPaid)
			: 0;

	return (
		<Section heading='Financial Summary'>
			<Card variant='outline' w='full' maxW='550px'>
				<CardBody>
					<Flex justify='space-between' py={2}>
						<Text>Return Value</Text>
						<Text color='red.500'>৳{returnTotal.toLocaleString()}</Text>
					</Flex>
					<Divider />
					<Flex justify='space-between' py={2}>
						<Text>Exchange Value</Text>
						<Text color='green.500'>৳{exchangeTotal.toLocaleString()}</Text>
					</Flex>
					<Divider />
					<Flex justify='space-between' py={2}>
						<Text>Price Difference</Text>
						<Text fontWeight='600'>৳{priceDiff.toLocaleString()} ({customerOwes ? 'Customer Owes' : 'Refund'})</Text>
					</Flex>
					{customerOwes ? (
						<>
							<Flex justify='space-between' py={2}>
								<Text>Customer Paid</Text>
								<Text color='teal.500' fontWeight='600'>৳{amountPaid.toLocaleString()}</Text>
							</Flex>
							<Divider />
							<Flex justify='space-between' py={2} align='center'>
								<Text fontWeight='bold'>Due Amount</Text>
								<Badge colorScheme={dueAmount > 0 ? 'red' : 'green'} fontSize='md' px={3} py={1} borderRadius='md'>
									{dueAmount > 0 ? `DUE: ৳${dueAmount.toLocaleString()}` : 'PAID IN FULL'}
								</Badge>
							</Flex>
						</>
					) : (
						<>
							<Flex justify='space-between' py={2}>
								<Text>Refunded to Customer</Text>
								<Text color='teal.500' fontWeight='600'>৳{amountRefunded.toLocaleString()}</Text>
							</Flex>
							<Divider />
							<Flex justify='space-between' py={2} align='center'>
								<Text fontWeight='bold'>Refund Status</Text>
								<Badge colorScheme={amountRefunded >= priceDiff ? 'green' : 'orange'} fontSize='md' px={3} py={1} borderRadius='md'>
									{amountRefunded >= priceDiff ? 'REFUND COMPLETED' : `REFUND DUE: ৳${(priceDiff - amountRefunded).toLocaleString()}`}
								</Badge>
							</Flex>
						</>
					)}

					{Array.isArray(data?.payments) && data.payments.length > 0 && (
						<Box mt={3} pt={3} borderTop='1px dashed' borderColor='gray.200'>
							<Text fontSize='xs' fontWeight='bold' textTransform='uppercase' color='gray.500' mb={2}>
								Payment Breakdown
							</Text>
							{data.payments.map((p: any, idx: number) => (
								<Flex key={idx} justify='space-between' fontSize='sm' py={1}>
									<Text textTransform='capitalize'>{p.method || 'Payment'}:</Text>
									<Text fontWeight='500'>৳{Number(p.amount || 0).toLocaleString()}</Text>
								</Flex>
							))}
						</Box>
					)}
				</CardBody>
			</Card>
		</Section>
	);
};
