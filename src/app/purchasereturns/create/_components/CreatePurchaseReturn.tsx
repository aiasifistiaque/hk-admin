'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
	CreateBody,
	CreateNav,
	InputRow as Row,
	VInput,
	VTextarea,
	useCustomToast,
	useGetQuery,
	usePostMutation,
	useRedirect,
} from '@/components/library';
import { userApi } from '@/components/library/store/services/commonApi';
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
	id?: string;
	purchaseItemKey: string;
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

const createEmptyRow = (): ReturnLine => ({
	id: Date.now().toString() + Math.random().toString(),
	purchaseItemKey: '',
	item: '',
	name: '',
	qty: 0,
	returnedQty: 0,
	availableQty: 0,
	unitPrice: 0,
	unitVat: 0,
	discountShare: 0,
	taxShare: 0,
	returnQty: 0,
});

const money = (value: number) => Number(value || 0).toLocaleString();

const todayInputValue = () => new Date().toISOString().split('T')[0];

const getId = (value: any) => {
	if (!value) return '';
	if (typeof value === 'string') return value;
	return value._id || value.id || '';
};

type CreatePurchaseReturnProps = {
	basePath?: string;
	apiPath?: string;
	title?: string;
};

const CreatePurchaseReturn = ({
	basePath = 'purchasereturns',
	apiPath = 'purchasereturns',
	title = 'Create New Purchase Return',
}: CreatePurchaseReturnProps) => {
	const toast = useToast();
	const [searchInvoice, setSearchInvoice] = useState('');
	const [purchaseId, setPurchaseId] = useState('');
	const [supplier, setSupplier] = useState('');

	const [returnDate, setReturnDate] = useState(todayInputValue());
	const [note, setNote] = useState('');
	const [rows, setRows] = useState<ReturnLine[]>([]);

	const [triggerSearch, searchResult] = userApi.useLazyGetQuery();

	const handleSearch = async () => {
		if (!searchInvoice) {
			toast({ title: 'Enter Purchase Slip No', status: 'warning', position: 'top-right' });
			return;
		}

		try {
			const res = await triggerSearch({ path: `purchases/invoice/${searchInvoice}` }).unwrap();
			if (res?._id) {
				setPurchaseId(res._id);
				setSupplier(res.supplier?._id || res.supplier);
			} else {
				toast({ title: 'Purchase not found', status: 'error', position: 'top-right' });
			}
		} catch (err) {
			toast({ title: 'Purchase not found', status: 'error', position: 'top-right' });
		}
	};

	const { data: prepData, isFetching: isFetchingPrep } = useGetQuery(
		{ path: `purchases/${purchaseId}/return-prep` },
		{ skip: !purchaseId },
	);

	const purchase = prepData?.doc || prepData?.data;

	useEffect(() => {
		if (!purchase?.items) return;
		const returnableRows = purchase.items
			.filter((item: any) => Number(item.availableQty || 0) > 0)
			.map((item: any) => ({
				...item,
				id: Date.now().toString() + Math.random().toString(),
				item: getId(item.item),
				warehouse: getId(item.warehouse),
				returnQty: Math.min(1, Number(item.availableQty || 0)),
			}));
		
		if (returnableRows.length === 0) {
			setRows([createEmptyRow()]);
		} else {
			setRows(returnableRows);
		}
	}, [purchaseId, purchase?.invoice, purchase?.items]);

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

	const handleItemSelect = (index: number, selectedPurchaseItemKey: string) => {
		const selectedItem = purchase?.items?.find((i: any) => i.purchaseItemKey === selectedPurchaseItemKey);
		if (!selectedItem) {
			setRows(current => {
				const newRows = [...current];
				newRows[index] = createEmptyRow();
				return newRows;
			});
			return;
		}

		setRows(current => {
			const newRows = [...current];
			newRows[index] = {
				...selectedItem,
				id: newRows[index].id,
				item: getId(selectedItem.item),
				warehouse: getId(selectedItem.warehouse),
				returnQty: Math.min(1, Number(selectedItem.availableQty || 0)),
			};
			return newRows;
		});
	};

	const handleQtyChange = (index: number, value: string) => {
		setRows(current => {
			const newRows = [...current];
			const row = newRows[index];
			const requestedQty = Number(value || 0);
			const returnQty = Math.max(0, Math.min(requestedQty, Number(row.availableQty || 0)));
			newRows[index] = { ...row, returnQty };
			return newRows;
		});
	};

	const removeRow = (index: number) => {
		setRows(current => {
			const newRows = [...current];
			newRows.splice(index, 1);
			if (newRows.length === 0) {
				return [createEmptyRow()];
			}
			return newRows;
		});
	};

	const addRow = () => {
		setRows(current => [...current, createEmptyRow()]);
	};

	const [trigger, result] = usePostMutation();

	useCustomToast({
		...result,
		successText: 'Purchase Return Created Successfully',
	});

	useRedirect({
		isSuccess: result?.isSuccess,
		path: `/${basePath}/${result?.data?.doc?._id}`,
		isLoading: result?.isLoading,
	});

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		if (!supplier) {
			toast({ title: 'Select a supplier', status: 'error', position: 'top-right' });
			return;
		}
		if (!purchaseId || !purchase) {
			toast({ title: 'Select a purchase invoice', status: 'error', position: 'top-right' });
			return;
		}

		const items = rows
			.filter(row => row.purchaseItemKey && Number(row.returnQty || 0) > 0)
			.map(row => ({
				purchaseItemKey: row.purchaseItemKey,
				item: row.item,
				variantId: row.variantId,
				qty: Number(row.returnQty || 0),
			}));

		if (!items.length) {
			toast({ title: 'Enter at least one returned quantity for selected items', status: 'error', position: 'top-right' });
			return;
		}

		trigger({
			invalidate: [apiPath, 'purchasereturns', 'purchases', 'stocks', 'suppliers'],
			path: apiPath,
			body: {
				purchase: purchase._id,
				purchaseInvoice: purchase.invoice,
				supplier,
				returnDate,
				items,
				discountRevert: finalTotals.discountRevert,
				taxAmount: finalTotals.taxAmount,
				roundingDiscount: finalTotals.roundingDiscount,
				subTotal: finalTotals.subTotal,
				total: finalTotals.total,
				refundAmount: finalTotals.refundAmount,
				note,
				warehouse: getId(purchase.warehouse),
				outlet: getId(purchase.outlet),
				status: 'completed',
			},
		});
	};

	return (
		<CreateBody justify="flex-start">
			<form onSubmit={handleSubmit}>
				<CreateNav
					path={basePath}
					title={title}
					isLoading={result?.isLoading}
				/>

			<Box pt="20px" pb={4} mb={4}>
				<Flex align="flex-end" gap={4}>
					<Box w="300px">
						<Text fontSize="sm" mb={1} color="gray.700">
							Purchase Slip No
						</Text>
						<Input
							placeholder="Enter Purchase Slip No"
							value={searchInvoice}
							onChange={e => setSearchInvoice(e.target.value)}
							onKeyDown={e => e.key === 'Enter' && handleSearch()}
							bg="white"
							size="sm"
							border="none"
							borderBottom="1px solid"
							borderColor="gray.400"
							borderRadius={0}
							_focus={{ outline: 'none', borderColor: 'gray.800' }}
						/>
					</Box>
					<Button
						onClick={handleSearch}
						isLoading={searchResult?.isFetching}
						bg="black"
						color="white"
						_hover={{ bg: 'gray.800' }}
						size="sm"
						px={6}
					>
						Go
					</Button>
				</Flex>
			</Box>

			{purchaseId && purchase && (
				<Box>
					<Box py={4}>
						<Row cols='180px minmax(240px, 320px) minmax(240px, 320px)'>
							<VInput
								name='returnDate'
								label='Date'
								type='date'
								value={returnDate}
								onChange={e => setReturnDate(e.target.value)}
							/>
							<Box>
								<Text fontSize='sm' mb={1} color='gray.700'>
									Supplier
								</Text>
								<Input
									size='sm'
									value={purchase?.supplier?.name || purchase?.supplier}
									isReadOnly
									bg="gray.50"
									border="none"
									borderBottom="1px solid"
									borderColor="gray.300"
									borderRadius={0}
								/>
							</Box>
							<Box>
								<Text fontSize='sm' mb={1} color='gray.700'>
									Purchase Invoice
								</Text>
								<Input
									size='sm'
									value={purchase.invoice}
									isReadOnly
									bg="gray.50"
									border="none"
									borderBottom="1px solid"
									borderColor="gray.300"
									borderRadius={0}
								/>
							</Box>
						</Row>
					</Box>

					<Box overflowX='auto' mt={4}>
						<Table size='sm' variant='simple'>
							<Thead bg='black'>
								<Tr>
									<Th color='white'>Item</Th>
									<Th color='white'>Purchases Slip No</Th>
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
								{rows.map((row, index) => (
									<Tr key={row.id}>
										<Td minW='320px'>
											<Select
												size='sm'
												value={row.purchaseItemKey}
												onChange={e => handleItemSelect(index, e.target.value)}
												border="1px solid"
												borderColor="gray.200"
												bg="white"
											>
												<option value="">Select Item</option>
												{purchase?.items?.map((opt: any) => (
													<option key={opt.purchaseItemKey} value={opt.purchaseItemKey}>
														{opt.name}
													</option>
												))}
											</Select>
										</Td>
										<Td minW='160px'>
											{row.purchaseItemKey ? purchase?.invoice : ''}
										</Td>
										<Td isNumeric>
											<Input
												size='sm'
												type='number'
												min={0}
												max={row.availableQty}
												value={row.purchaseItemKey ? row.returnQty : ''}
												textAlign='right'
												onChange={e => handleQtyChange(index, e.target.value)}
												isDisabled={!row.purchaseItemKey}
											/>
										</Td>
										<Td isNumeric>
											{row.purchaseItemKey ? row.availableQty : ''}
										</Td>
										<Td isNumeric>
											{row.purchaseItemKey ? money(row.unitPrice) : ''}
										</Td>
										<Td isNumeric>
											{row.purchaseItemKey ? money(Number(row.unitPrice || 0) * Number(row.returnQty || 0)) : ''}
										</Td>
										<Td textAlign='right'>
											<IconButton
												aria-label='Remove item'
												icon={<DeleteIcon />}
												size='sm'
												variant='ghost'
												colorScheme='red'
												onClick={() => removeRow(index)}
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
							bg='white'
							color='black'
							border='1px solid'
							borderColor='gray.300'
							onClick={addRow}
							_hover={{ bg: 'gray.50' }}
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

					<Box mt={6} pb="20px">
						<VTextarea
							name='note'
							label='Note'
							value={note}
							onChange={e => setNote(e.target.value)}
						/>
					</Box>
				</Box>
			)}
			</form>
		</CreateBody>
	);
};

export default CreatePurchaseReturn;
