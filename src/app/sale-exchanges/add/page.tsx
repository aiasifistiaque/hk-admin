'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
	useIsMobile,
	Column,
	useRedirect,
	usePostMutation,
	useLazyGetQuery,
	useCustomToast,
	CreateNav,
	CreateBody,
	VDataMenu,
	Label,
} from '@/components/library';

import { Box, Button, Alert, AlertIcon, useToast, Spinner, Flex, Text, Divider, Grid, GridItem, Textarea } from '@chakra-ui/react';
import {
	InvoiceLookup,
	ReturnItemsTable,
	ExchangeItemsSection,
	getExchangeTotals,
} from './_components';

type FormType = {
	exchangeDate: string;
	reason: string;
	condition: string;
	reasonNote: string;
	note: string;
	warehouse: string;
};

const normalizeReason = (reason: string) => {
	const reasonMap: Record<string, string> = {
		wrong_size: 'size-change',
		wrong_color: 'color-change',
		wrong_item: 'wrong-item',
		preference: 'other',
		better_option: 'upgrade',
	};

	return reasonMap[reason] || reason || undefined;
};

const normalizeCondition = (condition: string) => {
	const conditionMap: Record<string, string> = {
		like_new: 'opened',
		used_good: 'used',
	};

	return conditionMap[condition] || condition || undefined;
};

const CreateSaleExchange = () => {
	const isMobile = useIsMobile();
	const toast = useToast();
	const hasAutoSearched = useRef(false);

	const [saleData, setSaleData] = useState<any>(null);
	const [invoiceFromUrl, setInvoiceFromUrl] = useState<string | null>(null);
	const [isFromRedirection, setIsFromRedirection] = useState<boolean>(false);
	
	const [formData, setFormData] = useState<FormType>({
		exchangeDate: new Date().toISOString(),
		reason: 'other',
		condition: 'unopened',
		reasonNote: '',
		note: '',
		warehouse: '',
	});

	const [returnItems, setReturnItems] = useState<any[]>([]);
	const [exchangeItems, setExchangeItems] = useState<any[]>([]);

	const exchangeTotals = getExchangeTotals({
		returnItems,
		exchangeItems,
	});

	const handleChange = (e: any) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	const handleSaleFound = (sale: any) => {
		setSaleData(sale);
		if (sale.warehouse) {
			setFormData(prev => ({
				...prev,
				warehouse:
					typeof sale.warehouse === 'object'
						? sale.warehouse._id
						: sale.warehouse,
			}));
		}
		setReturnItems([]);
	};

	const [fetchSaleByInvoice, { isFetching: isLoadingSale }] = useLazyGetQuery();

	useEffect(() => {
		const invoice = new URLSearchParams(window.location.search).get('invoice');
		setInvoiceFromUrl(invoice);
		if (invoice) setIsFromRedirection(true);
	}, []);

	useEffect(() => {
		if (!invoiceFromUrl || saleData || hasAutoSearched.current) return;

		hasAutoSearched.current = true;
		fetchSaleByInvoice({ path: `sales/invoice/${invoiceFromUrl}` })
			.unwrap()
			.then((response: any) => {
				const sale = response?.data || response?.doc || response;
				if (!sale) {
					throw new Error('No sale found with this invoice');
				}
				handleSaleFound(sale);
			})
			.catch(() => {
				hasAutoSearched.current = false;
				setIsFromRedirection(false);
				toast({
					title: 'Error',
					description: `Failed to load sale with invoice #${invoiceFromUrl}`,
					status: 'error',
					duration: 5000,
					isClosable: true,
					position: 'top-right',
				});
				window.history.replaceState({}, '', '/sale-exchanges/add');
			});
	}, [invoiceFromUrl, saleData, fetchSaleByInvoice, toast]);

	const handleReturnItemChange = (items: any[]) => {
		setReturnItems(items);
	};

	const handleExchangeItemChange = (items: any[]) => {
		setExchangeItems(items);
	};

	const handleClearSale = () => {
		setSaleData(null);
		setReturnItems([]);
		setExchangeItems([]);
		setFormData({
			exchangeDate: new Date().toISOString(),
			reason: 'other',
			condition: 'unopened',
			reasonNote: '',
			note: '',
			warehouse: '',
		});
		hasAutoSearched.current = false;
		setIsFromRedirection(false);
		window.history.replaceState({}, '', '/sale-exchanges/add');
	};

	const [trigger, result] = usePostMutation();

	useCustomToast({
		...result,
		successText: 'Sale Exchange Created Successfully',
	});

	useRedirect({
		isSuccess: result?.isSuccess,
		path: `/sale-exchanges/${result?.data?.doc?._id}`,
		isLoading: result?.isLoading,
	});

	const handleSubmit = (e: any) => {
		e.preventDefault();

		if (!saleData) {
			toast({
				title: 'Error',
				description: 'Please select a sale invoice first',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		if (exchangeTotals.returnItems.length === 0) {
			toast({
				title: 'Error',
				description: 'Please select at least one item to return',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		if (!formData.warehouse) {
			toast({
				title: 'Error',
				description: 'Please select an outlet/warehouse for the new sale items',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		const createBody = {
			sale: saleData._id,
			saleInvoice: saleData.invoice,
			customer: saleData.customer?._id || saleData.customer,
			returnItems: exchangeTotals.returnItems,
			exchangeItems: exchangeTotals.exchangeItems,
			returnTotal: exchangeTotals.returnTotal,
			exchangeTotal: exchangeTotals.exchangeTotal,
			priceDifference: exchangeTotals.priceDifference,
			amountPaid: exchangeTotals.customerOwes
				? exchangeTotals.priceDifference
				: 0,
			amountRefunded: exchangeTotals.customerOwes
				? 0
				: Math.abs(exchangeTotals.priceDifference),
			reason: normalizeReason(formData.reason),
			reasonNote: formData.reasonNote,
			condition: normalizeCondition(formData.condition),
			warehouse: formData.warehouse,
			exchangeDate: formData.exchangeDate,
			note: formData.note,
			status: 'completed',
		};

		trigger({
			invalidate: ['saleexchanges', 'sales', 'stocks', 'customers'],
			path: 'saleexchanges',
			body: createBody,
		});
	};

	return (
		<CreateBody>
			<form onSubmit={handleSubmit}>
				<CreateNav
					path='sale-exchanges'
					title='Create Sale Exchange'
					isLoading={result?.isLoading || isLoadingSale}
				/>

				<Column gap={6} py={4}>
					{/* Invoice Lookup Section - Hidden if from redirection */}
					{!saleData && !isFromRedirection && (
						<InvoiceLookup onSaleFound={handleSaleFound} />
					)}
					{!saleData && isFromRedirection && (
						<Flex justify="center" align="center" h="200px">
							<Spinner size="xl" />
						</Flex>
					)}

					{saleData && (
						<Box>
							{!isFromRedirection && (
								<Button
									variant='outline'
									size='sm'
									onClick={handleClearSale}
									mx={4}
									my={4}
								>
									← Search Different Invoice
								</Button>
							)}

							{/* Top Section: Original Sale Info & Return Items */}
							<Box bg="white" _dark={{ bg: 'gray.800' }} p={6} borderRadius="md" shadow="sm" mb={6}>
								<Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={4} mb={6}>
									<GridItem>
										<Label>Date</Label>
										<Text fontWeight="bold">{new Date(saleData?.orderDate).toLocaleDateString()}</Text>
									</GridItem>
									<GridItem>
										<Label>Customer</Label>
										<Text fontWeight="bold">{saleData?.customer?.name || 'Walk-in Customer'}</Text>
									</GridItem>
									<GridItem>
										<Label>Sales Slip No</Label>
										<Text fontWeight="bold">{saleData?.invoice}</Text>
									</GridItem>
								</Grid>

								<ReturnItemsTable
									saleItems={saleData.items || []}
									returnItems={returnItems}
									onItemChange={handleReturnItemChange}
									isMobile={isMobile}
								/>

								<Box mb={6} textAlign="right">
									<Flex justify="flex-end" mb={2}>
										<Text w="200px">Return Grand Total:</Text>
										<Text w="150px" fontWeight="bold">৳{exchangeTotals.returnTotal.toLocaleString()}</Text>
									</Flex>
								</Box>
							</Box>

							{/* Bottom Section: New Sale Items & Final Totals */}
							<Box bg="white" _dark={{ bg: 'gray.800' }} p={6} borderRadius="md" shadow="sm" mb={6}>
								<Text fontSize="lg" fontWeight="bold" mb={4}>New Sale Items</Text>
								
								{/* Outlet Selection */}
								<Box mb={6} maxW="400px">
									<Label>Outlet <Text as="span" color="red.500">*</Text></Label>
									<VDataMenu
										model='warehouses'
										name='warehouse'
										value={formData.warehouse}
										onChange={handleChange}
									/>
								</Box>

								<ExchangeItemsSection
									exchangeItems={exchangeItems}
									onItemsChange={handleExchangeItemChange}
									isMobile={isMobile}
								/>

								<Divider my={6} />

								<Flex direction={{ base: 'column', md: 'row' }} justify="space-between" align="flex-start">
									<Box w={{ base: '100%', md: '50%' }} mb={{ base: 4, md: 0 }}>
										<Label>Note</Label>
										<Textarea 
											name="note" 
											value={formData.note} 
											onChange={handleChange} 
											placeholder="Add exchange note..." 
											bg="gray.50" 
											_dark={{ bg: 'gray.700' }}
										/>
									</Box>
									
									<Flex direction="column" align="flex-end" w={{ base: '100%', md: '50%' }}>
										<Flex mb={2} w="350px" justify="space-between">
											<Text>Exchange Grand Total:</Text>
											<Text fontWeight="bold">৳{exchangeTotals.exchangeTotal.toLocaleString()}</Text>
										</Flex>
										<Flex mb={2} w="350px" justify="space-between">
											<Text>Return Amount:</Text>
											<Text fontWeight="bold" color="red.500">- ৳{exchangeTotals.returnTotal.toLocaleString()}</Text>
										</Flex>
										<Divider w="350px" my={2} />
										<Flex mb={2} w="350px" justify="space-between" fontSize="lg">
											<Text fontWeight="bold">{exchangeTotals.customerOwes ? 'Due Amount (Customer Pays):' : 'Refund to Customer:'}</Text>
											<Text fontWeight="bold" color={exchangeTotals.customerOwes ? 'red.500' : 'green.500'}>
												৳{Math.abs(exchangeTotals.priceDifference).toLocaleString()}
											</Text>
										</Flex>
									</Flex>
								</Flex>
							</Box>
						</Box>
					)}
				</Column>
			</form>
		</CreateBody>
	);
};

export default CreateSaleExchange;
