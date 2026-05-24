'use client';

import React, { ReactNode, useEffect, useState } from 'react';
import {
	useIsMobile,
	Column,
	useRedirect,
	ShadowContainer as Container,
	useCustomToast,
	Tr,
	CreateNav,
	CreateBody,
	MintTableContainer,
	useGetByIdQuery,
	useUpdateByIdMutation,
} from '@/components/library';

import { Grid, Table, Thead, Tbody, Th, useToast } from '@chakra-ui/react';
import {
	HEADINGS,
	HeadingProps,
	getInvoiceTotal,
	FormSection,
	AddressSection,
} from './_components';
import PurchaseVariantProduct from '@/components/library/page/order/PurchaseVariantProduct';

type FormType = {
	shippingCost: number;
	paidAmount: number;
	date: string;
	customer: string;
	discount: number;
	paymentMethod: string;
	account: string;
	status: string;
	courier: string;
	courierFee: number;
	source: string;
	outlet: string;
};

const CreatePurchase = ({ params }: any) => {
	const isMobile = useIsMobile();
	const toast = useToast();

	const {
		data: orderData,
		isFetching: orderFetching,
		isSuccess: orderIsSuccess,
	} = useGetByIdQuery({ path: 'custom-order', id: params?.id }, { skip: !params?.id });

	const [formData, setFormData] = useState<FormType>({
		shippingCost: 0,
		paidAmount: 0,
		date: new Date().toISOString(),
		customer: '',
		paymentMethod: 'COD',
		account: '',
		discount: 0,
		status: 'pending',
		courier: '',
		courierFee: 0,
		source: '',
		outlet: '',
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

	const [items, setItems] = useState<any[]>([]);

	const invoice = getInvoiceTotal({
		prevData: orderData,
		items,
		discount: formData?.discount,
		shipping: formData?.shippingCost,
	});

	const handleChange = (e: any) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	const handleAddress = (e: any) => {
		setAddress({ ...address, [e.target.name]: e.target.value });
	};

	const setItem = ({
		item,
		qty,
		price,
		variantId,
		variantName,
	}: {
		item: any;
		price: any;
		qty: number;
		variantId: string;
		variantName?: string;
	}) => {
		// Create a new array with the updated items
		const newItems: any[] = items.map((existingItem: any) => {
			if (existingItem._id === item._id) {
				return {
					...existingItem,
					qty: qty,
					price: price,
					variantId: variantId,
					variantName: variantName,
					subTotal: price * qty,
				};
			}
			return existingItem;
		});

		setItems(newItems);
	};

	useEffect(() => {
		if (!orderFetching && orderData) {
			setFormData({
				shippingCost: orderData?.shippingCharge || 0,
				paidAmount: orderData?.paidAmount || 0,
				date: orderData?.orderDate
					? new Date(orderData?.orderDate).toISOString()
					: new Date().toISOString(),
				customer: orderData?.customer?._id || '',
				paymentMethod: orderData?.paymentMethod || 'COD',
				account: orderData?.account?._id || orderData?.account || '',
				discount: orderData?.discount || 0,
				status: orderData?.status || 'pending',
				courier: orderData?.courier || '',
				courierFee: orderData?.courierFee || 0,
				source: orderData?.source || '',
				outlet: orderData?.outlet?._id || orderData?.outlet || '',
			});

			setAddress({
				address: orderData?.address || '',
				name: orderData?.customer?.name || '',
				email: orderData?.customer?.email || '',
				phone: orderData?.phone || orderData?.customer?.phone || '',
				city: '',
				state: '',
				street: '',
				postalCode: '',
				country: orderData?.address?.country || 'Bangladesh',
			});
			setItems(
				orderData?.items?.map((existingItem: any) => ({
					name: existingItem?.name,
					id: existingItem?._id,
					_id: existingItem?._id,
					image: existingItem?.image,
					qty: existingItem?.qty,
					price: existingItem?.unitPrice,
					cost: existingItem?.cost || 0,
					variantId: existingItem?.variantId,
					variantName: existingItem?.variantName,
					subTotal: existingItem?.unitPrice * existingItem?.qty,
				})) || [],
			);
		}
	}, [orderIsSuccess, orderFetching]);

	const deleteItem = (_id: string) => {
		setItems((prevItems: any) => prevItems.filter((item: any) => item._id !== _id));
	};

	const [trigger, result] = useUpdateByIdMutation();

	useCustomToast({
		...result,
		successText: 'Invoice Updated Successfully',
	});

	useRedirect({
		isSuccess: result?.isSuccess,
		path: `/custom-order/${result?.data?._id}`,
		isLoading: result?.isLoading,
	});

	useEffect(() => {
		if (!orderFetching && orderIsSuccess) {
			setAddress({
				...address,
				name: orderData?.customer?.name || '',
				email: orderData?.customer?.email || '',
				phone: orderData?.phone || orderData?.customer?.phone || '',
				address: orderData?.address || '',
			});
		}
	}, [orderFetching]);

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

		trigger({
			invalidate: ['custom-order', 'stocks'],
			path: 'custom-order',
			id: params?.id,
			body: {
				address: address?.address,
				phone: address?.phone,
				customer: formData?.customer,
				total: invoice?.total,
				subTotal: invoice?.subTotal,
				account: formData?.account,
				paymentMethod: formData?.paymentMethod,
				paidAmount: Number(formData?.paidAmount),
				shippingCharge: Number(invoice?.shipping || 0),
				discount: Number(invoice?.discount || 0),
				dueAmount: invoice?.total - Number(formData?.paidAmount || 0),
				items: invoice?.items,
				orderDate: formData?.date,
				status: formData?.status,
				courier: formData?.courier || undefined,
				courierFee: Number(formData?.courierFee || 0),
				source: formData?.source || undefined,
				outlet: formData?.outlet || undefined,
			},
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
					<PurchaseVariantProduct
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

	if (orderFetching) {
		return (
			<div>
				<CreateNav
					isLoading={result?.isLoading}
					title='Edit Order'
					path='custom-order'
				/>
				<CreateBody
					justify='flex-start'
					pt='92px'>
					Loading
				</CreateBody>
			</div>
		);
	}

	return (
		<form onSubmit={handleSubmit}>
			<CreateNav
				isLoading={result?.isLoading}
				title='Edit Order'
				path='custom-order'
				// btnText='Update'
			/>
			<CreateBody
				justify='flex-start'
				pt='92px'>
				<Column
					gap={4}
					pb='64px'>
					<Section>
						<FormSection
							formData={formData}
							handleChange={handleChange}
							items={items}
							invoice={invoice}
							setItems={setItems}
						/>
					</Section>

					<MintTableContainer>{table}</MintTableContainer>
					<Section>
						<AddressSection
							address={address}
							handleAddress={handleAddress}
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
