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

import { Grid, Table, Thead, Tbody, Th, useToast } from '@chakra-ui/react';
import { HEADINGS, HeadingProps, FormSection } from '../../add/_components';
import TransferProduct from '@/components/library/page/order/TransferProduct';

const EditStockTransfer = () => {
	const { id } = useParams() as { id: string };
	const isMobile = useIsMobile();
	const toast = useToast();

	const { data: transferData, isFetching: transferFetching, isSuccess: transferSuccess } = useGetByIdQuery(
		{ path: 'stock-transfers', id: id },
		{ skip: !id }
	);

	const [formData, setFormData] = useState<any>({
		date: new Date().toISOString(),
		warehouseFrom: '',
		warehouseTo: '',
		note: '',
	});

	const [items, setItems] = useState<any>([]);

	useEffect(() => {
		if (transferSuccess && transferData) {
			setFormData({
				date: transferData?.date || new Date().toISOString(),
				warehouseFrom: transferData?.warehouseFrom?._id || transferData?.warehouseFrom || '',
				warehouseTo: transferData?.warehouseTo?._id || transferData?.warehouseTo || '',
				note: transferData?.note || '',
			});

			if (transferData?.items?.length > 0) {
				const formattedItems = transferData.items.map((item: any) => ({
					...item,
					_id: item.item?._id || item.item || item._id,
					name: item.item?.name || item.name || '',
					transferredQuantity: item.transferredQuantity || item.qty || item.quantity || 1,
				}));
				setItems(formattedItems);
			}
		}
	}, [transferSuccess, transferData]);

	const handleChange = (e: any) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	const setItem = ({ transferredQuantity, item }: any) => {
		const newItems: any[] = items.map((existingItem: any) => {
			if (existingItem._id === item._id) {
				return {
					...existingItem,
					transferredQuantity: transferredQuantity,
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
		successText: 'Stock Transfer Updated Successfully',
	});

	useRedirect({
		isSuccess: result?.isSuccess,
		path: `/stock-transfers`,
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

		if (formData.warehouseFrom === formData.warehouseTo) {
			toast({
				title: 'Error',
				description: 'Warehouse From and Warehouse To cannot be the same',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		const formattedItems = items.map((it: any) => {
			const qtyVal = Number(it.transferredQuantity) || 0;
			return {
				...it,
				transferredQuantity: qtyVal,
				transferQty: qtyVal,
				qty: qtyVal,
			};
		});

		const updateBody = {
			date: formData?.date,
			note: formData?.note,
			warehouseFrom: formData?.warehouseFrom,
			warehouseTo: formData?.warehouseTo,
			items: formattedItems,
		};

		trigger({
			invalidate: ['stock-transfers', 'stocks', 'items'],
			path: 'stock-transfers',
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
					<TransferProduct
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

	if (transferFetching) {
		return (
			<div>
				<CreateNav
					isLoading={result?.isLoading}
					title='Edit Stock Transfer'
					path='stock-transfers'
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
				title='Edit Stock Transfer'
				path='stock-transfers'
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

export default EditStockTransfer;
