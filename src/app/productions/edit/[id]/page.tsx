'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
	useIsMobile,
	Column,
	useRedirect,
	useUpdateByIdMutation,
	useGetByIdQuery,
	ShadowContainer as Container,
	useCustomToast,
	CreateNav,
	CreateBody,
	MintTableContainer,
	VDataMenu,
} from '@/components/library';

import { Grid, Table, Thead, Tbody, Th, Tr, useToast, Heading, Box, Flex, Textarea } from '@chakra-ui/react';
import { FormSection } from '../../add/_components';
import ProductionProduct from '@/components/library/page/order/ProductionProduct';

const EditProduction = () => {
	const { id } = useParams() as { id: string };
	const isMobile = useIsMobile();
	const toast = useToast();

	const { data: productionData, isFetching: productionFetching, isSuccess: productionSuccess } = useGetByIdQuery(
		{ path: 'productions', id: id },
		{ skip: !id }
	);

	const [formData, setFormData] = useState<any>({
		date: new Date().toISOString(),
		outlet: '',
		template: '',
		note: '',
	});

	const [rawMaterials, setRawMaterials] = useState<any[]>([]);
	const [finishedGoods, setFinishedGoods] = useState<any[]>([]);

	useEffect(() => {
		if (productionSuccess && productionData) {
			setFormData({ 
				date: productionData?.date || new Date().toISOString(),
				outlet: productionData?.outlet?._id || productionData?.outlet || '',
				template: productionData?.template?._id || productionData?.template || '',
				note: productionData?.note || '',
			});
			
			if (productionData?.rawMaterials?.length > 0) {
				const formattedRaw = productionData.rawMaterials.map((rm: any) => ({
					_id: rm.item?._id || rm.item || rm._id,
					name: rm.item?.name || rm.name,
					qty: rm.qty || 1,
				}));
				setRawMaterials(formattedRaw);
			}

			if (productionData?.finishedGoods?.length > 0) {
				const formattedFinished = productionData.finishedGoods.map((fg: any) => ({
					_id: fg.item?._id || fg.item || fg._id,
					name: fg.item?.name || fg.name,
					qty: fg.qty || 1,
				}));
				setFinishedGoods(formattedFinished);
			}
		}
	}, [productionSuccess, productionData]);

	const handleChange = (e: any) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	const setRawMaterialItem = (updatedItem: any) => {
		const newItems = rawMaterials.map((item: any) => {
			if (item._id === updatedItem._id) {
				return updatedItem;
			}
			return item;
		});
		setRawMaterials(newItems);
	};

	const setFinishedGoodItem = (updatedItem: any) => {
		const newItems = finishedGoods.map((item: any) => {
			if (item._id === updatedItem._id) {
				return updatedItem;
			}
			return item;
		});
		setFinishedGoods(newItems);
	};

	const deleteRawMaterial = (_id: string) => {
		setRawMaterials((prev) => prev.filter((item) => item._id !== _id));
	};

	const deleteFinishedGood = (_id: string) => {
		setFinishedGoods((prev) => prev.filter((item) => item._id !== _id));
	};

	const handleAddRawMaterial = (e: any) => {
		const { value } = e.target;
		if (!value) return;

		const ifExists = rawMaterials.some((item: any) => item._id === value._id);
		if (ifExists) {
			toast({
				title: 'Error',
				description: 'Item already added to raw materials',
				status: 'error',
				duration: 5000,
				isClosable: true,
			});
			return;
		}

		setRawMaterials([...rawMaterials, { _id: value._id, name: value.name, qty: 1 }]);
	};

	const handleAddFinishedGood = (e: any) => {
		const { value } = e.target;
		if (!value) return;

		const ifExists = finishedGoods.some((item: any) => item._id === value._id);
		if (ifExists) {
			toast({
				title: 'Error',
				description: 'Item already added to finished goods',
				status: 'error',
				duration: 5000,
				isClosable: true,
			});
			return;
		}

		setFinishedGoods([...finishedGoods, { _id: value._id, name: value.name, qty: 1 }]);
	};

	const [trigger, result] = useUpdateByIdMutation();

	useCustomToast({
		...result,
		successText: 'Production Updated Successfully',
	});

	useRedirect({
		isSuccess: result?.isSuccess,
		path: `/productions`,
		isLoading: result?.isLoading,
	});

	const handleSubmit = (e: any) => {
		e.preventDefault();
		if (rawMaterials.length === 0 && finishedGoods.length === 0) {
			toast({
				title: 'Error',
				description: 'Please add at least one raw material or finished good',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		const updateBody: any = {
			date: formData.date,
			note: formData.note,
			rawMaterials,
			finishedGoods,
		};

		if (formData.outlet) updateBody.outlet = formData.outlet;
		if (formData.template) updateBody.template = formData.template;

		trigger({
			invalidate: ['productions', 'stocks'],
			path: 'productions',
			id: id,
			body: updateBody,
		});
	};

	const tableHeaders = (
		<Thead bg="brand.500" {...(isMobile && { display: 'none' })}>
			<Tr>
				<Th color="white" textTransform="capitalize" fontSize="sm">Item Name</Th>
				<Th color="white" textTransform="capitalize" fontSize="sm" w="150px">Quantity</Th>
				<Th color="white" textTransform="capitalize" fontSize="sm" w="100px" textAlign="right">Action</Th>
			</Tr>
		</Thead>
	);

	if (productionFetching) {
		return (
			<div>
				<CreateNav
					isLoading={result?.isLoading}
					title='Edit Production'
					path='productions'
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
				title='Edit Production'
				path='productions'
			/>
			<CreateBody
				justify='flex-start'
				pt='92px'>
				<Column
					gap={6}
					pb='64px'>
					
					{/* Form Section */}
					<Grid gridTemplateColumns={{ base: '1fr', md: '1fr' }} gap={4}>
						<Container>
							<FormSection
								formData={formData}
								handleChange={handleChange}
								setRawMaterials={setRawMaterials}
								setFinishedGoods={setFinishedGoods}
							/>
						</Container>
					</Grid>

					{/* Raw Materials Section */}
					<Box bg="white" borderRadius="md" boxShadow="sm" overflow="hidden" border="1px solid" borderColor="gray.200">
						<Box p={4} pb={2}>
							<Heading size="md" color="gray.700" fontWeight="500">Raw Materials</Heading>
						</Box>
						<Table size='sm'>
							{tableHeaders}
							<Tbody>
								{rawMaterials.map((item: any, i: number) => (
									<ProductionProduct
										isMobile={isMobile}
										key={item._id}
										item={item}
										i={i}
										setItem={setRawMaterialItem}
										deleteItem={deleteRawMaterial}
									/>
								))}
							</Tbody>
						</Table>
						<Box p={3} borderTop="1px solid" borderColor="gray.200" bg="gray.50">
							<Flex justify="flex-end">
								<Box w="300px">
									<VDataMenu
										model='items'
										type='object'
										menuKey='name'
										value={''}
										unselect={false}
										onChange={handleAddRawMaterial}
										label="Search & Add Raw Material"
									/>
								</Box>
							</Flex>
						</Box>
					</Box>

					{/* Finished Goods Section */}
					<Box bg="white" borderRadius="md" boxShadow="sm" overflow="hidden" border="1px solid" borderColor="gray.200">
						<Box p={4} pb={2}>
							<Heading size="md" color="gray.700" fontWeight="500">Finished Goods</Heading>
						</Box>
						<Table size='sm'>
							{tableHeaders}
							<Tbody>
								{finishedGoods.map((item: any, i: number) => (
									<ProductionProduct
										isMobile={isMobile}
										key={item._id}
										item={item}
										i={i}
										setItem={setFinishedGoodItem}
										deleteItem={deleteFinishedGood}
									/>
								))}
							</Tbody>
						</Table>
						<Box p={3} borderTop="1px solid" borderColor="gray.200" bg="gray.50">
							<Flex justify="flex-end">
								<Box w="300px">
									<VDataMenu
										model='items'
										type='object'
										menuKey='name'
										value={''}
										unselect={false}
										onChange={handleAddFinishedGood}
										label="Search & Add Finished Good"
									/>
								</Box>
							</Flex>
						</Box>
					</Box>

					{/* Note Section */}
					<Box bg="white" borderRadius="md" p={4} boxShadow="sm" border="1px solid" borderColor="gray.200">
						<Textarea
							name="note"
							placeholder="Note"
							value={formData.note}
							onChange={handleChange}
							size="sm"
							variant="flushed"
							rows={3}
						/>
					</Box>

				</Column>
			</CreateBody>
		</form>
	);
};

export default EditProduction;
