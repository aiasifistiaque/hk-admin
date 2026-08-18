'use client';

import React, { ReactNode, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
	useIsMobile,
	Column,
	useRedirect,
	useUpdateByIdMutation,
	useGetByIdQuery,
	ShadowContainer as Container,
	useCustomToast,
	Tr,
	CreateNav,
	CreateBody,
	MintTableContainer,
} from '@/components/library';

// comment

import { Grid, Table, Thead, Tbody, Th, useToast } from '@chakra-ui/react';
import { HEADINGS, HeadingProps, getInvoiceTotal, FormSection } from '../../add/_components';
import PurchaseProduct from '@/components/library/page/order/AdjustProduct';

const EditAdjustment = () => {
	const { id } = useParams() as { id: string };
	const isMobile = useIsMobile();
	const toast = useToast();

	const { data: adjustmentData, isFetching: adjustmentFetching, isSuccess: adjustmentSuccess } = useGetByIdQuery(
		{ path: 'adjustments', id: id },
		{ skip: !id }
	);

	const [formData, setFormData] = useState<any>({
		date: new Date().toISOString(),
		warehouse: '',
		reason: 'Regular Adjustment',
	});

	const [items, setItems] = useState<any>([]);

	const invoice = getInvoiceTotal({
		items,
		discount: formData?.discount,
		shipping: formData?.shippingCost,
	});

	useEffect(() => {
		if (adjustmentSuccess && adjustmentData) {
			setFormData({
				date: adjustmentData?.date || new Date().toISOString(),
				warehouse: adjustmentData?.warehouse?._id || adjustmentData?.warehouse || '',
				reason: adjustmentData?.reason || 'Regular Adjustment',
			});

			if (adjustmentData?.items?.length > 0) {
				const formattedItems = adjustmentData.items.map((item: any) => ({
					...item,
					_id: item.item?._id || item.item || item._id,
					name: item.item?.name || item.name || '',
					adjustedQty: item.adjustedQty || 0,
					adjustmentQty: item.adjustmentQty || item.qty || item.quantity || 0,
				}));
				setItems(formattedItems);
			}
		}
	}, [adjustmentSuccess, adjustmentData]);

	const handleChange = (e: any) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	const setItem = ({ adjustmentQty, adjustedQty, item }: any) => {
		const newItems: any[] = items.map((existingItem: any) => {
			if (existingItem._id === item._id) {
				return {
					...existingItem,
					adjustedQty: adjustedQty,
					adjustmentQty: adjustmentQty,
				};
			}
			return existingItem;
		});

		setItems(newItems);
	};

	const deleteItem = (_id: string) => {
		setItems((prevItems: any) => prevItems.filter((item: any) => item._id !== _id));
	};

	const [trigger, result] = useUpdateByIdMutation();

	useCustomToast({
		...result,
		successText: 'Stock Adjustment Updated Successfully',
	});

	useRedirect({
		isSuccess: result?.isSuccess,
		path: `/adjustments`,
		isLoading: result?.isLoading,
	});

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

		const updateBody = {
			date: formData?.date,
			reason: formData?.reason,
			warehouse: formData?.warehouse,
			items: items,
		};

		trigger({
			invalidate: ['adjustments', 'stocks', 'items'],
			path: 'adjustments',
			id: id,
			body: updateBody,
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

	if (adjustmentFetching) {
		return (
			<div>
				<CreateNav
					isLoading={result?.isLoading}
					title='Edit Stock Adjustment'
					path='adjustments'
				/>
				<CreateBody justify='flex-start' pt='92px'>
					Loading...
				</CreateBody>
			</div>
		);
	}

	return (
		<form onSubmit={handleSubmit}>
			<CreateNav
				isLoading={result?.isLoading}
				title='Edit Stock Adjustment'
				path='adjustments'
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

export default EditAdjustment;
