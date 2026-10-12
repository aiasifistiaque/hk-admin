'use client';

import React, { ReactNode, useEffect, useRef, useState } from 'react';
import {
	useIsMobile,
	Column,
	useRedirect,
	usePostMutation,
	ShadowContainer as Container,
	useCustomToast,
	Tr,
	JsonView,
	CreateNav,
	CreateBody,
	MintTableContainer,
	useGetByIdQuery,
	PurchaseProduct,
	useExportMutation,
} from '@/components/library';

import { Button, Grid, Table, Thead, Tbody, Th, useToast } from '@chakra-ui/react';
import {
	HEADINGS,
	HeadingProps,
	getInvoiceTotal,
	FormSection,
	AddressSection,
} from './_components';
// import QcMain from '@/components/new/QcMain';

type FormType = {
	shippingCost: number;
	paidAmount: number;
	date: string;
	customer: string;
	discount: number;
	warehouse: string;
	paymentMethod: string;
};

const CreatePurchase = ({ params }: any) => {
	const isMobile = useIsMobile();
	const toast = useToast();
	const printAfterSave = useRef(false);
	const formRef = useRef<HTMLFormElement>(null);

	const [formData, setFormData] = useState<any>({
		shippingCost: 0,
		paidAmount: 0,
		date: new Date().toISOString(),
		customer: '',
		paymentMethod: '',
		discount: 0,
		warehouse: '',
		deliverLater: false,
		deliveryDate: '',
		deliveryTime: '',
		delivered: false,
		discountType: 'percentage', // percentage or flat
		roundUpDiscount: 0,
		note: '',
		attachment: '',
	});

	const [address, setAddress] = useState<any>({
		name: '',
		email: '',
		phone: '',
		city: '',
		address: '',
		state: '',
		street: '',
		postalCode: '',
		country: 'Bangladesh',
	});

	const [items, setItems] = useState<any>([]);

	const invoice = getInvoiceTotal({
		items,
		discount: formData?.discount,
		roundUpDiscount: formData?.roundUpDiscount,
		discountType: formData?.discountType,
		shipping: formData?.shippingCost,
	});

	const handleChange = (e: any) => {
		const target = e.target;
		const value = target.type === 'checkbox' ? target.checked : target.value;
		setFormData({ ...formData, [target.name]: value });
	};

	const handleAddress = (e: any) => {
		setAddress({ ...address, [e.target.name]: e.target.value });
	};

	const setItem = ({ item, qty, price }: { item: any; price: any; qty: number }) => {
		// Create a new array with the updated items
		const newItems: any[] = items.map((existingItem: any) => {
			const isMatch = item.variantId
				? existingItem.variantId === item.variantId
				: existingItem._id === item._id;
			if (isMatch) {
				return {
					...existingItem,
					qty: qty,
					price: price,
					subTotal: price * qty,
				};
			}
			return existingItem;
		});

		setItems(newItems);
	};

	const deleteItem = (_id: string, variantId?: string) => {
		setItems((prevItems: any) =>
			prevItems.filter((item: any) =>
				variantId ? item.variantId !== variantId : item._id !== _id
			)
		);
	};

	const [trigger, result] = usePostMutation();
	const [exportTrigger, exportResult] = useExportMutation();

	useCustomToast({
		...result,
		successText: 'Invoice Created Successfully',
	});

	// Handle print after save
	useEffect(() => {
		if (result?.isSuccess && result?.data?.doc?.id && printAfterSave.current) {
			exportTrigger({
				path: 'sales',
				body: { id: result.data.doc.id },
				type: 'invoice/dl',
				action: 'print',
			});
			printAfterSave.current = false;
		}
	}, [result?.isSuccess]);

	// Removed useRedirect so user stays on page.

	const { data, isFetching, isSuccess } = useGetByIdQuery(
		{
			path: 'customers',
			id: formData?.customer,
		},
		{
			skip: !formData?.customer,
		}
	);

	useEffect(() => {
		if (!isFetching && isSuccess) {
			setAddress({
				...address,
				name: data?.name,
				email: data?.email,
				phone: data?.phone,
			});
		}
	}, [isFetching]);

	const handleSubmit = (e: any) => {
		e.preventDefault();
		if (items?.length === 0) {
			toast({
				title: 'Error',
				description: 'Please add at least one product',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		const createBody = {
			address: address?.address,
			customer: formData?.customer,
			total: invoice?.total,
			subTotal: invoice?.subTotal,
			account: formData?.paymentMethod,
			paymentMethod: formData?.paymentMethod,
			note: formData?.note,
			paidAmount: Number(formData?.paidAmount),
			// origin: 'invoice',
			shippingCharge: Number(invoice?.shipping || 0),
			discount: Number(invoice?.discount || 0),
			roundUpDiscount: Number(invoice?.roundUpDiscount || 0),
			dueAmount: invoice?.total - Number(formData?.paidAmount || 0),
			items: invoice?.items,
			orderDate: formData?.date,
			warehouse: formData?.warehouse,
		};

		console.log('[SUBMIT] Sale items:', invoice?.items?.map((i: any) => ({
			_id: i._id,
			name: i.name,
			variantId: i.variantId,
		})));

		trigger({
			invalidate: ['sales', 'products', 'orders'],
			path: 'sales',
			body: createBody,
		});
	};

	const table = (
		<Table size='sm'>
			<Thead {...(isMobile && { display: 'none' })}>
				<Tr>
					{HEADINGS?.map((heading: HeadingProps, i: number) => (
						<Th
							isNumeric={heading?.isNumeric}
							key={i}>
							{heading?.content}
						</Th>
					))}
				</Tr>
			</Thead>

			<Tbody>
				{items?.map((item: any, i: number) => (
					<PurchaseProduct
						isMobile={isMobile}
						key={i}
						item={item}
						i={i}
						setItem={setItem}
						deleteItem={deleteItem}
					/>
				))}
			</Tbody>
		</Table>
	);

	return (
		<form ref={formRef} onSubmit={handleSubmit}>
			<CreateNav
				isLoading={result?.isLoading}
				title='Invoice'
				path='sales'
				extraButtons={
					<Button
						size='sm'
						colorScheme='blue'
						isDisabled={!result?.isSuccess}
						isLoading={exportResult?.isLoading}
						onClick={() => {
							if (result?.data?.doc?.id) {
								exportTrigger({
									path: 'sales',
									body: { id: result.data.doc.id },
									type: 'invoice/dl',
									action: 'print',
								});
							}
						}}>
						Print
					</Button>
				}
			/>
			<CreateBody
				justify='flex-start'
				pt='92px'>
				<Column
					gap={4}
					pb='64px'>
					<FormSection
						formData={formData}
						handleChange={handleChange}
						items={items}
						invoice={invoice}
						setItems={setItems}
						table={<MintTableContainer>{table}</MintTableContainer>}
					/>
					{/* <QcMain phone={address?.phone} /> */}
					<Section>
						<AddressSection
							address={address}
							handleAddress={handleAddress}
							note={formData.note}
							handleChange={handleChange}
						/>
					</Section>
				</Column>
			</CreateBody>
		</form>
	);
};

const Section = ({ children }: { children: ReactNode }) => (
	<Grid
		gridTemplateColumns={{ base: '1fr', md: '1fr' }}
		gap={4}>
		<Container>{children}</Container>
	</Grid>
);

export default CreatePurchase;
