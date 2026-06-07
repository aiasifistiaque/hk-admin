// 'use client';

// import React, { useState } from 'react';
// import {
// 	useIsMobile,
// 	Column,
// 	useRedirect,
// 	usePostMutation,
// 	useCustomToast,
// 	CreateNav,
// 	CreateBody,
// 	VSection,
// } from '@/components/library';

// import { Box, Button, Alert, AlertIcon, useToast } from '@chakra-ui/react';
// import { InvoiceLookup, FormSection, ReturnItemsTable, getReturnTotal } from './_components';

// type FormType = {
// 	returnDate: string;
// 	reason: string;
// 	condition: string;
// 	refundMethod: string;
// 	account: string;
// 	restockingFee: number;
// 	reasonNote: string;
// 	note: string;
// 	warehouse: string;
// };

// const CreateSaleReturn = () => {
// 	const isMobile = useIsMobile();
// 	const toast = useToast();

// 	const [saleData, setSaleData] = useState<any>(null);
// 	const [formData, setFormData] = useState<FormType>({
// 		returnDate: new Date().toISOString(),
// 		reason: '',
// 		condition: 'unopened',
// 		refundMethod: 'cash',
// 		account: '',
// 		restockingFee: 0,
// 		reasonNote: '',
// 		note: '',
// 		warehouse: '',
// 	});

// 	const [returnItems, setReturnItems] = useState<any[]>([]);

// 	const returnTotals = getReturnTotal({
// 		items: returnItems,
// 		restockingFee: formData.restockingFee,
// 	});

// 	const handleChange = (e: any) => {
// 		setFormData({ ...formData, [e.target.name]: e.target.value });
// 	};

// 	const handleSaleFound = (sale: any) => {
// 		setSaleData(sale);
// 		// Pre-populate warehouse from original sale
// 		if (sale.warehouse) {
// 			setFormData(prev => ({
// 				...prev,
// 				warehouse: typeof sale.warehouse === 'object' ? sale.warehouse._id : sale.warehouse,
// 			}));
// 		}
// 		// Initialize return items from sale items
// 		const initialItems =
// 			sale.items?.map((item: any) => ({
// 				...item,
// 				qty: item.qty || item.quantity || 0,
// 				unitPrice: item.unitPrice || item.price || 0,
// 				returnQty: 0,
// 			})) || [];
// 		setReturnItems(initialItems);
// 	};

// 	const handleItemChange = (items: any[]) => {
// 		setReturnItems(items);
// 	};

// 	const handleClearSale = () => {
// 		setSaleData(null);
// 		setReturnItems([]);
// 		setFormData({
// 			returnDate: new Date().toISOString(),
// 			reason: '',
// 			condition: 'unopened',
// 			refundMethod: 'cash',
// 			account: '',
// 			restockingFee: 0,
// 			reasonNote: '',
// 			note: '',
// 			warehouse: '',
// 		});
// 	};

// 	const [trigger, result] = usePostMutation();

// 	useCustomToast({
// 		...result,
// 		successText: 'Sale Return Created Successfully',
// 	});

// 	useRedirect({
// 		isSuccess: result?.isSuccess,
// 		path: `/sale-returns/${result?.data?.doc?._id}`,
// 		isLoading: result?.isLoading,
// 	});

// 	const handleSubmit = (e: any) => {
// 		e.preventDefault();

// 		// Validation
// 		if (!saleData) {
// 			toast({
// 				title: 'Error',
// 				description: 'Please select a sale invoice first',
// 				status: 'error',
// 				duration: 5000,
// 				isClosable: true,
// 				position: 'top-right',
// 			});
// 			return;
// 		}

// 		if (returnTotals.items.length === 0) {
// 			toast({
// 				title: 'Error',
// 				description: 'Please select at least one item to return',
// 				status: 'error',
// 				duration: 5000,
// 				isClosable: true,
// 				position: 'top-right',
// 			});
// 			return;
// 		}

// 		if (!formData.reason) {
// 			toast({
// 				title: 'Error',
// 				description: 'Please select a return reason',
// 				status: 'error',
// 				duration: 5000,
// 				isClosable: true,
// 				position: 'top-right',
// 			});
// 			return;
// 		}

// 		if (!formData.warehouse) {
// 			toast({
// 				title: 'Error',
// 				description: 'Please select a warehouse for restocking',
// 				status: 'error',
// 				duration: 5000,
// 				isClosable: true,
// 				position: 'top-right',
// 			});
// 			return;
// 		}

// 		const createBody = {
// 			sale: saleData._id,
// 			saleInvoice: saleData.invoice,
// 			customer: saleData.customer?._id || saleData.customer,
// 			items: returnTotals.items,
// 			subTotal: returnTotals.subTotal,
// 			total: returnTotals.total,
// 			refundAmount: returnTotals.refundAmount,
// 			restockingFee: Number(formData.restockingFee) || 0,
// 			reason: formData.reason,
// 			reasonNote: formData.reasonNote,
// 			condition: formData.condition,
// 			refundMethod: formData.refundMethod,
// 			account: formData.account || undefined,
// 			warehouse: formData.warehouse,
// 			returnDate: formData.returnDate,
// 			note: formData.note,
// 			status: 'completed', // Auto-approve for now
// 		};

// 		trigger({
// 			invalidate: ['salereturns', 'sales', 'stocks', 'customers'],
// 			path: 'salereturns',
// 			body: createBody,
// 		});
// 	};

// 	return (
// 		<CreateBody>
// 			<form onSubmit={handleSubmit}>
// 				<CreateNav
// 					path='sale-returns'
// 					title='Create Sale Return'
// 					isLoading={result?.isLoading}
// 				/>

// 				<Column
// 					gap={6}
// 					py={4}>
// 					{/* Invoice Lookup Section */}
// 					{!saleData ? (
// 						<InvoiceLookup onSaleFound={handleSaleFound} />
// 					) : (
// 						<Box>
// 							<Button
// 								variant='outline'
// 								size='sm'
// 								onClick={handleClearSale}
// 								mb={4}>
// 								← Search Different Invoice
// 							</Button>

// 							{/* Form Section */}
// 							<FormSection
// 								handleChange={handleChange}
// 								formData={formData}
// 								returnTotals={returnTotals}
// 								saleData={saleData}
// 							/>

// 							{/* Items Selection Table */}
// 							<ReturnItemsTable
// 								saleItems={saleData.items || []}
// 								returnItems={returnItems}
// 								onItemChange={handleItemChange}
// 								isMobile={isMobile}
// 							/>

// 							{/* Summary Alert */}
// 							{returnTotals.totalItems > 0 && (
// 								<Alert
// 									status='info'
// 									borderRadius='md'
// 									mt={4}>
// 									<AlertIcon />
// 									Returning {returnTotals.totalItems} item(s) with total refund of ৳
// 									{returnTotals.refundAmount.toLocaleString()}
// 								</Alert>
// 							)}
// 						</Box>
// 					)}
// 				</Column>
// 			</form>
// 		</CreateBody>
// 	);
// };

// export default CreateSaleReturn;

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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

import {
	Box,
	Button,
	Alert,
	AlertIcon,
	useToast,
	Spinner,
	Center,
} from '@chakra-ui/react';
// import { getReturnTotal } from '.';
import {
	InvoiceLookup,
	FormSection,
	ReturnItemsTable,
	getReturnTotal,
} from '.';

type FormType = {
	returnDate: string;
	reason: string;
	condition: string;
	refundMethod: string;
	account: string;
	restockingFee: number;
	reasonNote: string;
	note: string;
	warehouse: string;
};

const CreateSaleReturn = () => {
	const router = useRouter();
	const isMobile = useIsMobile();
	const toast = useToast();
	const searchParams = useSearchParams();
	const invoiceFromUrl = searchParams.get('invoice');
	const hasAutoSearched = useRef(false);

	const [saleData, setSaleData] = useState<any>(null);
	const [existingSaleReturn, setExistingSaleReturn] = useState<any>(null);
	const [isLoadingSale, setIsLoadingSale] = useState(false);
	const [fetchSaleByInvoiceQuery] = useLazyGetQuery();
	const [formData, setFormData] = useState<FormType>({
		returnDate: new Date().toISOString(),
		reason: '',
		condition: 'unopened',
		refundMethod: 'cash',
		account: '',
		restockingFee: 0,
		reasonNote: '',
		note: '',
		warehouse: '',
	});

	const [returnItems, setReturnItems] = useState<any[]>([]);

	const returnTotals = getReturnTotal({
		items: returnItems,
		restockingFee: formData.restockingFee,
	});

	// Auto-search sale by invoice when URL param is present
	useEffect(() => {
		if (invoiceFromUrl && !saleData && !hasAutoSearched.current) {
			hasAutoSearched.current = true;
			fetchSaleByInvoice(invoiceFromUrl);
		}
	}, [invoiceFromUrl]);

	const fetchSaleByInvoice = async (invoice: string) => {
		setIsLoadingSale(true);
		try {
			const data = await fetchSaleByInvoiceQuery({
				path: `sales/invoice/${invoice}`,
			}).unwrap();

			// Adjust based on your API response structure
			const sale = data.doc || data.data || data;

			if (!sale) {
				throw new Error('No sale found with this invoice');
			}

			handleSaleFound(sale);
		} catch (error) {
			console.error('Error fetching sale:', error);
			toast({
				title: 'Error',
				description: `Failed to load sale with invoice #${invoice}`,
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			// Clear the URL param on error and reset search flag
			hasAutoSearched.current = false;
			window.history.replaceState({}, '', '/sale-returns/add');
		} finally {
			setIsLoadingSale(false);
		}
	};

	const handleChange = (e: any) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	const handleSaleFound = (sale: any) => {
		if (sale?.canCreateSaleReturn === false) {
			setSaleData(null);
			setReturnItems([]);
			setExistingSaleReturn(sale.existingSaleReturn);
			toast({
				title: 'Return already exists',
				description: `Invoice #${sale.invoice} already has a sale return.`,
				status: 'warning',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		setExistingSaleReturn(null);
		setSaleData(sale);
		if (sale?.invoice) {
			window.history.replaceState(
				{},
				'',
				`/sale-returns/add?invoice=${encodeURIComponent(sale.invoice)}`,
			);
		}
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
				qty: item.qty || item.quantity || 0,
				unitPrice: item.unitPrice || item.price || 0,
				returnQty: 0,
			})) || [];
		setReturnItems(initialItems);
	};

	const handleItemChange = (items: any[]) => {
		setReturnItems(items);
	};

	const handleClearSale = () => {
		setSaleData(null);
		setExistingSaleReturn(null);
		setReturnItems([]);
		setFormData({
			returnDate: new Date().toISOString(),
			reason: '',
			condition: 'unopened',
			refundMethod: 'cash',
			account: '',
			restockingFee: 0,
			reasonNote: '',
			note: '',
			warehouse: '',
		});
		// Clear URL param and reset search flag
		hasAutoSearched.current = false;
		window.history.replaceState({}, '', '/sale-returns/add');
	};

	const [trigger, result] = usePostMutation();

	useCustomToast({
		...result,
		successText: 'Sale Return Created Successfully',
	});

	useRedirect({
		isSuccess: result?.isSuccess,
		path: `/sale-returns/${result?.data?.doc?._id}`,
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

		if (saleData?.canCreateSaleReturn === false) {
			toast({
				title: 'Return already exists',
				description: 'This invoice already has a sale return.',
				status: 'warning',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		if (returnTotals.items.length === 0) {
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

		if (!formData.reason) {
			toast({
				title: 'Error',
				description: 'Please select a return reason',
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
				description: 'Please select a warehouse for restocking',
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
			items: returnTotals.items,
			subTotal: returnTotals.subTotal,
			total: returnTotals.total,
			refundAmount: returnTotals.refundAmount,
			restockingFee: Number(formData.restockingFee) || 0,
			reason: formData.reason,
			reasonNote: formData.reasonNote,
			condition: formData.condition,
			refundMethod: formData.refundMethod,
			account: formData.account || undefined,
			warehouse: formData.warehouse,
			returnDate: formData.returnDate,
			note: formData.note,
			status: 'completed',
		};

		trigger({
			invalidate: ['salereturns', 'sales', 'stocks', 'customers'],
			path: 'salereturns',
			body: createBody,
		});
	};

	// Show loading spinner while auto-fetching sale from URL
	if (isLoadingSale) {
		return (
			<CreateBody>
				<CreateNav
					path='sale-returns'
					title='Create Sale Return'
					isLoading={false}
				/>
				<Center py={20} flexDirection='column' gap={4}>
					<Spinner size='xl' />
					<Box>Loading invoice #{invoiceFromUrl}...</Box>
				</Center>
			</CreateBody>
		);
	}

	return (
		<CreateBody>
			<form onSubmit={handleSubmit}>
				<CreateNav
					path='sale-returns'
					title='Create Sale Return'
					isLoading={result?.isLoading}
				/>

				<Column gap={6} py={4}>
					{/* Only show InvoiceLookup if no sale data AND no invoice in URL */}
					{!saleData && !existingSaleReturn ? (
						<InvoiceLookup onSaleFound={handleSaleFound} />
					) : existingSaleReturn ? (
						<Alert
							status='warning'
							borderRadius='md'
							alignItems='center'
							justifyContent='space-between'
							gap={4}
						>
							<AlertIcon />
							<Box flex='1'>
								A return already exists for invoice #{invoiceFromUrl}.
							</Box>
							<Button
								size='sm'
								onClick={() =>
									router.push(`/sale-returns/${existingSaleReturn._id}`)
								}
							>
								View Existing Return
							</Button>
						</Alert>
					) : saleData ? (
						<Box>
							<Button
								variant='outline'
								size='sm'
								onClick={handleClearSale}
								mb={4}
							>
								← Search Different Invoice
							</Button>

							{/* Show info alert when loaded from URL */}
							{invoiceFromUrl && (
								<Alert status='info' borderRadius='md' mb={4}>
									<AlertIcon />
									Processing return for Invoice #{saleData.invoice}
								</Alert>
							)}

							{/* Form Section - "Original Sale Info" starts here */}
							<FormSection
								handleChange={handleChange}
								formData={formData}
								returnTotals={returnTotals}
								saleData={saleData}
							/>

							{/* Items Selection Table */}
							<ReturnItemsTable
								saleItems={saleData.items || []}
								returnItems={returnItems}
								onItemChange={handleItemChange}
								isMobile={isMobile}
							/>

							{/* Summary Alert */}
							{returnTotals.totalItems > 0 && (
								<Alert status='info' borderRadius='md' mt={4}>
									<AlertIcon />
									Returning {returnTotals.totalItems} item(s) with total refund
									of ৳{returnTotals.refundAmount.toLocaleString()}
								</Alert>
							)}
						</Box>
					) : null}
				</Column>
			</form>
		</CreateBody>
	);
};

export default CreateSaleReturn;
