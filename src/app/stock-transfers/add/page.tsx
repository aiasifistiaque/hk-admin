'use client';

import React, { ReactNode, useEffect, useState } from 'react';
import {
	useIsMobile,
	Column,
	useRedirect,
	usePostMutation,
	ShadowContainer as Container,
	useCustomToast,
	Tr,
	CreateNav,
	CreateBody,
	MintTableContainer,
} from '@/components/library';

import { Grid, Table, Thead, Tbody, Th, useToast } from '@chakra-ui/react';
import { HEADINGS, HeadingProps, FormSection } from './_components';
import TransferProduct from '@/components/library/page/order/TransferProduct';

const CreateStockTransfer = () => {
	const isMobile = useIsMobile();
	const toast = useToast();

	const [formData, setFormData] = useState<any>({
		date: new Date().toISOString(),
		warehouseFrom: '',
		warehouseTo: '',
		note: '',
	});

	const [items, setItems] = useState<any>([]);

	const handleChange = (e: any) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	const setItem = ({ transferredQuantity, item }: any) => {
		const val = Number(transferredQuantity) || 0;
		const newItems: any[] = items.map((existingItem: any) => {
			if (existingItem._id === item._id) {
				return {
					...existingItem,
					transferredQuantity: val,
					transferQty: val,
					qty: val,
				};
			}
			return existingItem;
		});

		setItems(newItems);
	};

	const deleteItem = (_id: string) => {
		setItems((prevItems: any) => prevItems.filter((item: any) => item._id !== _id));
	};

	const [trigger, result] = usePostMutation();

	useCustomToast({
		...result,
		successText: 'Stock Transfer Created Successfully',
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

		const hasInvalidQty = items.some(
			(it: any) => !it.transferredQuantity || Number(it.transferredQuantity) <= 0
		);
		if (hasInvalidQty) {
			toast({
				title: 'Error',
				description: 'Transfer quantity must be greater than 0 for all items',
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

		const createBody = {
			date: formData?.date,
			note: formData?.note,
			warehouseFrom: formData?.warehouseFrom,
			warehouseTo: formData?.warehouseTo,
			items: formattedItems,
		};

		trigger({
			invalidate: ['stock-transfers', 'stocks', 'items'],
			path: 'stock-transfers',
			body: createBody,
		});
	};

	useEffect(() => {
		setItems([]);
	}, [formData.warehouseFrom]);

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

	return (
		<form onSubmit={handleSubmit}>
			<CreateNav
				isLoading={result?.isLoading}
				title='Stock Transfer'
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

export default CreateStockTransfer;
