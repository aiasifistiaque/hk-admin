'use client';

import React, { useState } from 'react';
import {
	Box,
	Input,
	Button,
	Alert,
	AlertIcon,
	Card,
	CardBody,
	Grid,
	GridItem,
	Badge,
	Spinner,
	Flex,
	Text,
	useColorModeValue,
} from '@chakra-ui/react';
import { Section, Label, useGetQuery } from '@/components/library';

interface InvoiceLookupProps {
	onSaleFound: (sale: any) => void;
}

const InvoiceLookup = ({ onSaleFound }: InvoiceLookupProps) => {
	const [invoice, setInvoice] = useState('');
	const [searchInvoice, setSearchInvoice] = useState('');
	const focusBorderColor = useColorModeValue('#171717', 'whitesmoke');
	const buttonBg = useColorModeValue('#000000', 'whitesmoke');
	const buttonColor = useColorModeValue('white', '#171717');
	const buttonHoverBg = useColorModeValue('#171717', 'gray.200');
	const resultBorderColor = useColorModeValue('#171717', 'whitesmoke');

	const { data, isFetching, isError, error } = useGetQuery(
		{
			path: `sales/invoice/${searchInvoice}`,
		},
		{
			skip: !searchInvoice,
		},
	);

	const handleSearch = () => {
		if (invoice.trim()) {
			setSearchInvoice(invoice.trim());
		}
	};

	const handleKeyPress = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter') {
			handleSearch();
		}
	};
	// console.log('data sale:', data);
	const handleSelect = () => {
		if (data?.data) {
			onSaleFound(data.data);
		}
	};

	const sale = data?.data;

	return (
		<Section heading='Find Sale Invoice'>
			<Box w='full'>
				<Flex gap={2} mb={4}>
					<Input
						placeholder='Enter sale invoice number (e.g., INV-0001)'
						value={invoice}
						onChange={e => setInvoice(e.target.value)}
						onKeyPress={handleKeyPress}
						flex={1}
						bg='white'
						borderColor='gray.200'
						focusBorderColor={focusBorderColor}
						_focus={{
							borderColor: focusBorderColor,
							boxShadow: `0 0 0 1px ${focusBorderColor}`,
						}}
						_focusVisible={{
							borderColor: focusBorderColor,
							boxShadow: `0 0 0 1px ${focusBorderColor}`,
						}}
						_dark={{ bg: 'gray.800' }}
					/>
					<Button
						bg={buttonBg}
						color={buttonColor}
						_hover={{ bg: buttonHoverBg }}
						_active={{ bg: buttonHoverBg }}
						_focusVisible={{
							boxShadow: `0 0 0 2px ${focusBorderColor}`,
						}}
						onClick={handleSearch}
						isLoading={isFetching}
					>
						Search
					</Button>
				</Flex>

				{isFetching && (
					<Flex justify='center' py={4}>
						<Spinner />
					</Flex>
				)}

				{isError && searchInvoice && (
					<Alert status='error' borderRadius='md'>
						<AlertIcon />
						{(error as any)?.data?.message ||
							'Sale invoice not found. Please check the invoice number and try again.'}
					</Alert>
				)}

				{sale && !isFetching && (
					<Card variant='outline' borderColor={resultBorderColor}>
						<CardBody>
							<Grid
								templateColumns={{ base: '1fr', md: 'repeat(4, 1fr)' }}
								gap={4}
								mb={4}
							>
								<GridItem>
									<Label>Invoice</Label>
									<Text fontWeight='bold'>{sale.invoice}</Text>
								</GridItem>
								<GridItem>
									<Label>Customer</Label>
									<Text>{sale.customer?.name || 'Walk-in Customer'}</Text>
								</GridItem>
								<GridItem>
									<Label>Date</Label>
									<Text>
										{new Date(
											sale.orderDate || sale.date || sale.createdAt,
										).toLocaleDateString()}
									</Text>
								</GridItem>
								<GridItem>
									<Label>Status</Label>
									<Badge
										colorScheme={
											sale.status === 'completed' ? 'green' : 'yellow'
										}
									>
										{sale.status}
									</Badge>
								</GridItem>
								<GridItem>
									<Label>Items</Label>
									<Text>{sale.items?.length || 0} item(s)</Text>
								</GridItem>
								<GridItem>
									<Label>Total Amount</Label>
									<Text fontWeight='bold'>
										৳{Number(sale.total || 0).toLocaleString()}
									</Text>
								</GridItem>
								<GridItem>
									<Label>Warehouse</Label>
									<Text>{sale.warehouse?.name || 'N/A'}</Text>
								</GridItem>
								<GridItem>
									<Label>Payment Status</Label>
									<Badge
										colorScheme={
											sale.paymentStatus === 'paid' ? 'green' : 'orange'
										}
									>
										{sale.paymentStatus || 'N/A'}
									</Badge>
								</GridItem>
							</Grid>

							<Button
								bg={buttonBg}
								color={buttonColor}
								_hover={{ bg: buttonHoverBg }}
								_active={{ bg: buttonHoverBg }}
								_focusVisible={{
									boxShadow: `0 0 0 2px ${focusBorderColor}`,
								}}
								onClick={handleSelect}
								w='full'
							>
								Proceed with Exchange
							</Button>
						</CardBody>
					</Card>
				)}
			</Box>
		</Section>
	);
};

export default InvoiceLookup;
