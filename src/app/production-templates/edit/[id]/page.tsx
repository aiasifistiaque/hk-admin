'use client';

import React, { useEffect, useState } from 'react';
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
	VDataMenu,
} from '@/components/library';

import { useParams } from 'next/navigation';
import { Grid, Table, Thead, Tbody, Th, Tr, useToast, Heading, Box, Flex } from '@chakra-ui/react';
import { FormSection } from '../../add/_components';
import ProductionProduct from '@/components/library/page/order/ProductionProduct';

const EditProductionTemplate = () => { 
	const { id } = useParams() as { id: string };
	const isMobile = useIsMobile();
	const toast = useToast();

	const { data: templateData, isFetching: templateFetching, isSuccess: templateSuccess } = useGetByIdQuery(
		{ path: 'production-templates', id: id },
		{ skip: !id }
	);

	const [formData, setFormData] = useState<any>({
		name: '',
	});

	const [rawMaterials, setRawMaterials] = useState<any[]>([]);
	const [finishedGoods, setFinishedGoods] = useState<any[]>([]);

	useEffect(() => {
		if (templateSuccess && templateData) {
			setFormData({ name: templateData?.name || '' });
			
			if (templateData?.rawMaterials?.length > 0) {
				const formattedRaw = templateData.rawMaterials.map((rm: any) => ({
					_id: rm.item || rm._id,
					name: rm.name,
					qty: rm.qty || 1,
				}));
				setRawMaterials(formattedRaw);
			}

			if (templateData?.finishedGoods?.length > 0) {
				const formattedFinished = templateData.finishedGoods.map((fg: any) => ({
					_id: fg.item || fg._id,
					name: fg.name,
					qty: fg.qty || 1,
				}));
				setFinishedGoods(formattedFinished);
			}
		}
	}, [templateSuccess, templateData]);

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
		successText: 'Production Template Updated Successfully',
	});

	useRedirect({
		isSuccess: result?.isSuccess,
		path: `/production-templates`,
		isLoading: result?.isLoading,
	});

	const handleSubmit = (e: any) => {
		e.preventDefault();
		if (!formData.name) {
			toast({
				title: 'Error',
				description: 'Please enter template name',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}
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
			name: formData.name,
			rawMaterials,
			finishedGoods,
		};

		trigger({
			invalidate: ['production-templates'],
			path: 'production-templates',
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

	if (templateFetching) {
		return (
			<div>
				<CreateNav
					isLoading={result?.isLoading}
					title='Edit Production Template'
					path='production-templates'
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
				title='Edit Production Template'
				path='production-templates'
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

				</Column>
			</CreateBody>
		</form>
	);
};

export default EditProductionTemplate;
