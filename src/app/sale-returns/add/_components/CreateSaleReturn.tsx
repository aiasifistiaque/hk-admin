'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
	CreateBody,
	CreateNav,
	InputRow as Row,
	VDataMenu,
	VInput,
	VTextarea,
	useCustomToast,
	useGetQuery,
	usePostMutation,
	useRedirect,
} from '@/components/library';
import {
	Box,
	Button,
	Flex,
	IconButton,
	Input,
	Select,
	Table,
	Tbody,
	Td,
	Text,
	Th,
	Thead,
	Tr,
	useToast,
} from '@chakra-ui/react';
import { DeleteIcon } from '@chakra-ui/icons';

type ReturnLine = {
	saleItemKey: string;
	item: string;
	variantId?: string;
	name: string;
	qty: number;
	returnedQty: number;
	availableQty: number;
	unitPrice: number;
	unitVat: number;
	discountShare: number;
	taxShare: number;
	returnQty: number;
};

const money = (value: number) => Number(value || 0).toLocaleString();

const todayInputValue = () => new Date().toISOString().split('T')[0];

const getId = (value: any) => {
	if (!value) return '';
	if (typeof value === 'string') return value;
	return value._id || value.id || '';
};

type CreateSaleReturnProps = {
	basePath?: string;
	apiPath?: string;
	title?: string;
};

const CreateSaleReturn = ({
	basePath = 'sale-returns',
	apiPath = 'salereturns',
	title = 'Create New Sales Return',
}: CreateSaleReturnProps) => {
	const toast = useToast();
	const [customer, setCustomer] = useState('');
	const [saleId, setSaleId] = useState('');
	const [returnDate, setReturnDate] = useState(todayInputValue());
	const [note, setNote] = useState('');
	const [rows, setRows] = useState<ReturnLine[]>([]);
	const [removedKeys, setRemovedKeys] = useState<string[]>([]);

	const { data: invoiceData, isFetching: isFetchingInvoices } = useGetQuery(
		{ path: `sales/customer/${customer}/invoices` },
		{ skip: !customer },
	);

	const { data: prepData, isFetching: isFetchingPrep } = useGetQuery(
		{ path: `sales/${saleId}/return-prep` },
		{ skip: !saleId },
	);

	const sale = prepData?.doc || prepData?.data;
	const invoices = invoiceData?.doc || invoiceData?.data || [];

	useEffect(() => {
		setSaleId('');
		setRows([]);
		setRemovedKeys([]);
	}, [customer]);

	useEffect(() => {
		if (!sale?.items) return;
		const returnableRows = sale.items
			.filter((item: any) => Number(item.availableQty || 0) > 0)
			.map((item: any) => ({
				...item,
				item: getId(item.item),
				warehouse: getId(item.warehouse),
				returnQty: Math.min(1, Number(item.availableQty || 0)),
			}));
		setRows(returnableRows);
		setRemovedKeys([]);
	}, [saleId, sale?.invoice]);

	const totals = useMemo(() => {
		return rows.reduce(
			(acc, row) => {
				const returnQty = Number(row.returnQty || 0);
				const subTotal = Number(row.unitPrice || 0) * returnQty;
				const discount =
					Number(row.qty || 0) > 0
						? (Number(row.discountShare || 0) / Number(row.qty || 1)) * returnQty
						: 0;
				const tax = Number(row.unitVat || 0) * returnQty;

				acc.subTotal += subTotal;
				acc.discountRevert += discount;
				acc.taxAmount += tax;
				return acc;
			},
			{
				subTotal: 0,
				discountRevert: 0,
				taxAmount: 0,
				roundingDiscount: 0,
			},
		);
	}, [rows]);

	const finalTotals = useMemo(() => {
		const subTotal = Math.round(totals.subTotal * 100) / 100;
		const discountRevert = Math.round(totals.discountRevert * 100) / 100;
		const taxAmount = Math.round(totals.taxAmount * 100) / 100;
		const roundingDiscount = Math.round(totals.roundingDiscount * 100) / 100;
		const total = Math.round((subTotal - discountRevert + taxAmount - roundingDiscount) * 100) / 100;

		return {
			subTotal,
			discountRevert,
			taxAmount,
			roundingDiscount,
			total,
			refundAmount: total,
		};
	}, [totals]);

	const selectedInvoice = invoices.find((invoice: any) => invoice._id === saleId);
	const availableToAdd =
		sale?.items?.filter(
			(item: any) =>
				Number(item.availableQty || 0) > 0 &&
				!rows.some(row => row.saleItemKey === item.saleItemKey) &&
				!removedKeys.includes(item.saleItemKey),
		) || [];

	const handleCustomerChange = (e: any) => setCustomer(e.target.value || '');

	const handleQtyChange = (saleItemKey: string, value: string) => {
		setRows(current =>
			current.map(row => {
				if (row.saleItemKey !== saleItemKey) return row;
				const requestedQty = Number(value || 0);
				const returnQty = Math.max(0, Math.min(requestedQty, Number(row.availableQty || 0)));
				return { ...row, returnQty };
			}),
		);
	};

	const removeRow = (saleItemKey: string) => {
		setRows(current => current.filter(row => row.saleItemKey !== saleItemKey));
		setRemovedKeys(current => [...current, saleItemKey]);
	};

	const addRow = () => {
		const item = availableToAdd[0];
		if (!item) return;
		setRows(current => [
			...current,
			{
				...item,
				item: getId(item.item),
				warehouse: getId(item.warehouse),
				returnQty: Math.min(1, Number(item.availableQty || 0)),
			},
		]);
		setRemovedKeys(current => current.filter(key => key !== item.saleItemKey));
	};

	const [trigger, result] = usePostMutation();

	useCustomToast({
		...result,
		successText: 'Product Return Created Successfully',
	});

	useRedirect({
		isSuccess: result?.isSuccess,
		path: `/${basePath}/${result?.data?.doc?._id}`,
		isLoading: result?.isLoading,
	});

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		if (!customer) {
			toast({ title: 'Select a customer', status: 'error', position: 'top-right' });
			return;
		}
		if (!saleId || !sale) {
			toast({ title: 'Select a sales invoice', status: 'error', position: 'top-right' });
			return;
		}

		const items = rows
			.filter(row => Number(row.returnQty || 0) > 0)
			.map(row => ({
				saleItemKey: row.saleItemKey,
				item: row.item,
				variantId: row.variantId,
				qty: Number(row.returnQty || 0),
			}));

		if (!items.length) {
			toast({ title: 'Enter at least one returned quantity', status: 'error', position: 'top-right' });
			return;
		}

		trigger({
			invalidate: [apiPath, 'salereturns', 'sales', 'stocks', 'customers'],
			path: apiPath,
			body: {
				sale: sale._id,
				saleInvoice: sale.invoice,
				customer,
				returnDate,
				items,
				discountRevert: finalTotals.discountRevert,
				taxAmount: finalTotals.taxAmount,
				roundingDiscount: finalTotals.roundingDiscount,
				subTotal: finalTotals.subTotal,
				total: finalTotals.total,
				refundAmount: finalTotals.refundAmount,
				note,
				warehouse: getId(sale.warehouse || selectedInvoice?.warehouse),
				outlet: getId(sale.outlet || selectedInvoice?.outlet),
				status: 'completed',
			},
		});
	};

	return (
		<CreateBody>
			<form onSubmit={handleSubmit}>
				<CreateNav
					path={basePath}
					title={title}
					isLoading={result?.isLoading}
				/>

				<Box py={4}>
					<Row cols='180px minmax(240px, 320px) minmax(240px, 320px)'>
						<VInput
							name='returnDate'
							label='Date'
							type='date'
							value={returnDate}
							onChange={e => setReturnDate(e.target.value)}
						/>
						<VDataMenu
							name='customer'
							label='Customer'
							model='customers'
							value={customer}
							onChange={handleCustomerChange}
							isRequired
						/>
						<Box>
							<Text fontSize='sm' mb={1} color='gray.600'>
								Sales Invoice
							</Text>
							<Select
								size='sm'
								value={saleId}
								onChange={e => setSaleId(e.target.value)}
								isDisabled={!customer || isFetchingInvoices}
							>
								<option value=''>
									{customer ? 'Select sales invoice' : 'Select customer first'}
								</option>
								{invoices.map((invoice: any) => (
									<option key={invoice._id} value={invoice._id}>
										{invoice.invoice} - Tk {money(invoice.total)}
									</option>
								))}
							</Select>
						</Box>
					</Row>
				</Box>

				<Box overflowX='auto' mt={4}>
					<Table size='sm' variant='simple'>
						<Thead bg='cyan.600'>
							<Tr>
								<Th color='white'>Item</Th>
								<Th color='white'>Sales Slip No</Th>
								<Th color='white' isNumeric>
									Returned Quantity
								</Th>
								<Th color='white' isNumeric>
									Available Quantity to Return
								</Th>
								<Th color='white' isNumeric>
									Price Per Unit(Tk)
								</Th>
								<Th color='white' isNumeric>
									Sub Total(Tk)
								</Th>
								<Th color='white'></Th>
							</Tr>
						</Thead>
						<Tbody>
							{rows.map(row => (
								<Tr key={row.saleItemKey}>
									<Td minW='320px'>{row.name}</Td>
									<Td minW='160px'>{sale?.invoice || selectedInvoice?.invoice}</Td>
									<Td isNumeric>
										<Input
											size='sm'
											type='number'
											min={0}
											max={row.availableQty}
											value={row.returnQty}
											textAlign='right'
											onChange={e => handleQtyChange(row.saleItemKey, e.target.value)}
										/>
									</Td>
									<Td isNumeric>{row.availableQty}</Td>
									<Td isNumeric>{money(row.unitPrice)}</Td>
									<Td isNumeric>{money(Number(row.unitPrice || 0) * Number(row.returnQty || 0))}</Td>
									<Td textAlign='right'>
										<IconButton
											aria-label='Remove item'
											icon={<DeleteIcon />}
											size='sm'
											variant='ghost'
											colorScheme='red'
											onClick={() => removeRow(row.saleItemKey)}
										/>
									</Td>
								</Tr>
							))}
						</Tbody>
					</Table>

					{!rows.length && (
						<Flex justify='center' py={8} color='gray.500'>
							{isFetchingPrep ? 'Loading invoice items...' : 'No returnable items selected'}
						</Flex>
					)}
				</Box>

				<Flex justify='flex-end' mt={4}>
					<Button
						size='sm'
						colorScheme='cyan'
						onClick={addRow}
						isDisabled={!availableToAdd.length}
					>
						+Add
					</Button>
				</Flex>

				<Box maxW='520px' mt={6}>
					<Row cols='190px 1fr'>
						<Text fontSize='sm'>Discount Revert</Text>
						<Input size='sm' isReadOnly value={finalTotals.discountRevert} textAlign='right' />
						<Text fontSize='sm'>Return Grand Total(Tk)</Text>
						<Input size='sm' isReadOnly value={finalTotals.total} textAlign='right' />
						<Text fontSize='sm'>Return Tax Amount(Tk)</Text>
						<Input size='sm' isReadOnly value={finalTotals.taxAmount} textAlign='right' />
						<Text fontSize='sm'>Round-Up Discount(Tk)</Text>
						<Input size='sm' isReadOnly value={finalTotals.roundingDiscount} textAlign='right' />
						<Text fontSize='sm'>Returned Amount inc. Tax(Tk)</Text>
						<Input size='sm' isReadOnly value={finalTotals.refundAmount} textAlign='right' />
					</Row>
				</Box>

				<Box mt={6}>
					<VTextarea
						name='note'
						label='Note'
						value={note}
						onChange={e => setNote(e.target.value)}
					/>
				</Box>

				<Flex gap={4} mt={8} borderTop='1px solid' borderColor='gray.200' pt={4}>
					<Button
						type='submit'
						size='sm'
						colorScheme='cyan'
						isLoading={result?.isLoading}
					>
						Save
					</Button>
					<Button as='a' href={`/${basePath}`} size='sm' colorScheme='red'>
						Cancel
					</Button>
				</Flex>
			</form>
		</CreateBody>
	);
};

export default CreateSaleReturn;
