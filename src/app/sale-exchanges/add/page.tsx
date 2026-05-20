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
} from '@/components/library';

import { Box, Button, Alert, AlertIcon, useToast } from '@chakra-ui/react';
import {
	InvoiceLookup,
	FormSection,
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
	const [formData, setFormData] = useState<FormType>({
		exchangeDate: new Date().toISOString(),
		reason: '',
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
		// Pre-populate warehouse from original sale
		if (sale.warehouse) {
			setFormData(prev => ({
				...prev,
				warehouse:
					typeof sale.warehouse === 'object'
						? sale.warehouse._id
						: sale.warehouse,
			}));
		}
		// Initialize return items from sale items
		const initialItems =
			sale.items?.map((item: any) => ({
				...item,
				variant:
					item.variant ||
					item.variantShortName ||
					item.variantName ||
					item.variantId ||
					'',
				variantName:
					item.variantName || item.variant || item.variantShortName || '',
				variantShortName: item.variantShortName || item.variant || '',
				quantity: item.qty || item.quantity || 0,
				price: item.unitPrice || item.price || 0,
				returnQty: 0,
			})) || [];
		setReturnItems(initialItems);
	};

	const [fetchSaleByInvoice, { isFetching: isLoadingSale }] = useLazyGetQuery();

	useEffect(() => {
		setInvoiceFromUrl(
			new URLSearchParams(window.location.search).get('invoice'),
		);
	}, []);

	useEffect(() => {
		if (!invoiceFromUrl || saleData || hasAutoSearched.current) return;

		hasAutoSearched.current = true;
		fetchSaleByInvoice({ path: `sales/invoice/${invoiceFromUrl}` })
			.unwrap()
			.then((response: any) => {
				const sale = response?.data || response?.doc || response;
				console.log('sale:', sale);
				if (!sale) {
					throw new Error('No sale found with this invoice');
				}

				handleSaleFound(sale);
			})
			.catch(() => {
				hasAutoSearched.current = false;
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
			reason: '',
			condition: 'unopened',
			reasonNote: '',
			note: '',
			warehouse: '',
		});
		hasAutoSearched.current = false;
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

		// Validation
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

		if (exchangeTotals.exchangeItems.length === 0) {
			toast({
				title: 'Error',
				description: 'Please add at least one item for exchange',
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
				description: 'Please select a warehouse',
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
			status: 'completed', // Auto-approve for now
		};

		trigger({
			invalidate: ['saleexchanges', 'sales', 'stocks', 'customers'],
			path: 'saleexchanges',
			body: createBody,
		});
	};
	console.log('sale data:', saleData);
	return (
		<CreateBody>
			<form onSubmit={handleSubmit}>
				<CreateNav
					path='sale-exchanges'
					title='Create Sale Exchange'
					isLoading={result?.isLoading || isLoadingSale}
				/>

				<Column gap={6} py={4}>
					{/* Invoice Lookup Section */}
					{!saleData ? (
						<InvoiceLookup onSaleFound={handleSaleFound} />
					) : (
						<Box>
							<Button
								variant='outline'
								size='sm'
								onClick={handleClearSale}
								mx={4}
								my={4}
							>
								← Search Different Invoice
							</Button>

							{/* Return Items Selection */}
							<ReturnItemsTable
								saleItems={saleData.items || []}
								returnItems={returnItems}
								onItemChange={handleReturnItemChange}
								isMobile={isMobile}
							/>

							{/* Exchange Items Selection */}
							<ExchangeItemsSection
								exchangeItems={exchangeItems}
								onItemsChange={handleExchangeItemChange}
								isMobile={isMobile}
							/>

							{/* Form Section with Summary */}
							<FormSection
								handleChange={handleChange}
								formData={formData}
								exchangeTotals={exchangeTotals}
								saleData={saleData}
							/>

							{/* Summary Alert */}
							{(exchangeTotals.totalReturnItems > 0 ||
								exchangeTotals.totalExchangeItems > 0) && (
								<Alert
									status={exchangeTotals.customerOwes ? 'warning' : 'success'}
									borderRadius='md'
									mt={4}
								>
									<AlertIcon />
									{exchangeTotals.customerOwes
										? `Customer needs to pay additional ৳${Math.abs(
												exchangeTotals.priceDifference,
											).toLocaleString()}`
										: `Refund ৳${Math.abs(
												exchangeTotals.priceDifference,
											).toLocaleString()} to customer`}
								</Alert>
							)}
						</Box>
					)}
				</Column>
			</form>
		</CreateBody>
	);
};

export default CreateSaleExchange;
