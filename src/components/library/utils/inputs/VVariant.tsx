import { FC, useEffect, useState, useRef } from 'react';

import { FormControl, Stack, Flex, Heading, Input, Grid, Box, Text } from '@chakra-ui/react';
import {
	HelperText,
	Label,
	Column,
	radius,
	JsonView,
	VTags,
	useGetAllQuery,
} from '../../';
import VImageArray from './VImageArray';
import { normalizeImages, applyVariantImageChange } from './variantImageUtils';
import { Table, Tr, Th, Td, TableContainer, Tbody, Thead } from '@chakra-ui/react';

type FormDataType = {
	value: any;
	onChange: any;
	isRequired?: boolean;
	label?: string;
	helper?: string;
	isDisabled?: boolean;
	name: any;
	hasImage?: boolean;
	limit?: number;
	section?: any;
	form?: any;
};

const variantFields = [
	{ key: 'buyPrice', label: 'Cost Price' },
	{ key: 'price', label: 'Sale Price' },
	{ key: 'barcode', label: 'Barcode' },
	{ key: 'sku', label: 'SKU' },
];

const VVariant: FC<FormDataType> = ({
	value,
	onChange,
	isRequired = false,
	label,
	helper,
	isDisabled = false,
	name,
	limit = 999,
	form,
	section,
	...props
}) => {
	const { colors, sizes, attributes: formAttributes, customAttributes } = form || {};
	const [variants, setVariants] = useState(value || []);
	const [attributes, setAttributes] = useState<any>([]);
	const { data: warehouses } = useGetAllQuery({ path: 'warehouses', limit: '999' });

	const prevPriceRef = useRef(form?.price);
	const prevBuyPriceRef = useRef(form?.buyPrice);

	useEffect(() => {
		const priceChanged = form?.price !== prevPriceRef.current;
		const buyPriceChanged = form?.buyPrice !== prevBuyPriceRef.current;

		if (priceChanged || buyPriceChanged) {
			const currentVariants = value || variants || [];
			const updatedVariants = currentVariants.map((v: any) => ({
				...v,
				price: priceChanged ? form?.price : v.price,
				buyPrice: buyPriceChanged ? form?.buyPrice : v.buyPrice,
			}));
			
			setVariants(updatedVariants);
			onChange({
				target: {
					name,
					value: updatedVariants,
				},
			});
			prevPriceRef.current = form?.price;
			prevBuyPriceRef.current = form?.buyPrice;
		}
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [form?.price, form?.buyPrice]);

	// Generate all combinations of attribute values
	const generateVariantCombinations = (attrs: string[], customAttrs: any) => {
		if (!attrs || attrs.length === 0) return [];

		const attrValues = attrs.map(attr => ({
			label: attr,
			values: customAttrs?.[attr] || [],
		}));

		// Filter out attributes with no values
		const validAttrs = attrValues.filter(attr => attr.values.length > 0);
		if (validAttrs.length === 0) return [];

		// Generate all combinations
		const combinations: any[] = [];

		const generateCombos = (index: number, current: any[]) => {
			if (index === validAttrs.length) {
				combinations.push([...current]);
				return;
			}

			const attr = validAttrs[index];
			for (const val of attr.values) {
				current.push({ label: attr.label, value: val });
				generateCombos(index + 1, current);
				current.pop();
			}
		};

		generateCombos(0, []);
		return combinations;
	};

	useEffect(() => {
		let variantArr: any = [];

		// Use new attribute-based system if attributes are defined
		if (formAttributes && Array.isArray(formAttributes) && formAttributes.length > 0) {
			const combinations = generateVariantCombinations(formAttributes, customAttributes);

			combinations.forEach((combo: any[], comboIdx: number) => {
				const variantName = combo.map(attr => `${attr.label}-${attr.value}`).join(',');
				const prodName = combo
					.map(attr => `${attr.label.charAt(0).toUpperCase() + attr.label.slice(1)}=${attr.value}`)
					.join(', ');
				const existingVariant = value?.find(
					(v: any) => v.name?.toLowerCase() === variantName.toLowerCase()
				);

				if (existingVariant) {
					variantArr.push(existingVariant);
				} else {
					const baseCode = form?.code || form?.barcode || '';
					const generatedBarcode = baseCode
						? `${baseCode}${String(comboIdx + 1).padStart(2, '0')}`
						: form?.barcode || '';

					variantArr.push({
						name: variantName,
						price: form?.price,
						buyPrice: form?.buyPrice,
						prodName: form?.name + ', ' + prodName,
						stock: 0,
						sku: form?.sku,
						barcode: generatedBarcode,
						images: [],
						attributes: combo,
						openingStock:
							warehouses?.doc?.map((warehouse: any) => ({
								warehouse: warehouse._id,
								stock: 0,
							})) || [],
					});
				}
			});
		} else {
			// Keep existing variants if no attributes
			variantArr = value || [];
		}

		setVariants(variantArr);
		onChange({
			target: {
				name,
				value: variantArr,
			},
		});
	}, [form?.attributes, form?.customAttributes, form?.colors, form?.sizes]);

	const onVariantValueChange = (index: number, field: string, fieldValue: any) => {
		const updatedVariants = [...value];
		updatedVariants[index] = {
			...updatedVariants[index],
			[field]: fieldValue,
		};
		setVariants(updatedVariants);
		onChange({
			target: {
				name,
				value: updatedVariants,
			},
		});
	};

	const onVariantImagesChange = (index: number, payload: any, action?: string) => {
		onVariantValueChange(
			index,
			'images',
			applyVariantImageChange(value?.[index]?.images, payload, action)
		);
	};

	const onAttributesChange = (newAttributes: any) => {
		setAttributes(newAttributes);

		// Update customAttributes to only include current attributes
		const updatedCustomAttributes: any = {};
		newAttributes.forEach((attr: string) => {
			// Keep existing values if attribute still exists, otherwise initialize empty array
			updatedCustomAttributes[attr] = customAttributes?.[attr] || [];
		});

		// Update the form with cleaned customAttributes
		onChange({
			target: {
				name: 'customAttributes',
				value: updatedCustomAttributes,
			},
		});
	};

	return (
		<FormControl isRequired={isRequired}>
			<VTags
				value={form?.attributes || []}
				label='Attributes'
				name='attributes'
				onChange={e => {
					onAttributesChange(e.target.value);
					onChange({
						target: {
							name: 'attributes',
							value: e.target.value,
						},
					});
				}}
			/>
			{/* <JsonView data={form} /> */}
			<Grid
				gap={4}
				my={4}
				gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }}>
				{form?.attributes &&
					form?.attributes.length > 0 &&
					form?.attributes?.map((attr: string, i: number) => (
						<VTags
							key={i}
							value={customAttributes?.[attr] || []}
							label={`Values for ${attr}`}
							name={`customAttributes.${attr}`}
							onChange={e => {
								const updatedCustomAttributes = {
									...(customAttributes || {}),
									[attr]: e.target.value,
								};
								onChange({
									target: {
										name: 'customAttributes',
										value: updatedCustomAttributes,
									},
								});
							}}
						/>
					))}
			</Grid>

			<Stack w='full'>
				<Label fontSize='22px'>{label}</Label>
				<Column
					gap={4}
					my={4}>
					<Flex
						w='full'
						align='center'
						gap={6}>
						<Column
							gap={4}
							w='full'>
							<Heading size='sm'>Manage Product Variations</Heading>
							<Flex gap={1} w='full'>
								<TableContainer display={{ base: 'none', lg: 'block' }} w='full'>
									<Table
										w='full'
										size='sm'
										sx={{ 'th, td': { px: 2, py: 2 }, tableLayout: 'fixed' }}
										variant='simple'
										borderRadius={radius?.MODAL}
										borderWidth={1}>
										<Thead>
											<Tr>
												<Th>Name</Th>
												<Th>Cost Price</Th>
												<Th>Sale Price</Th>
												<Th>Barcode</Th>
												<Th>SKU</Th>
												<Th w='100px'>Images</Th>
											</Tr>
										</Thead>
										<Tbody>
											{value?.map((item: any, i: number) => (
												<Tr key={i}>
													<Td fontWeight='600'>{item?.name}:</Td>
													<Td>
														<Input
															w='full'
															size='sm'
															value={item?.buyPrice}
															name='buyPrice'
															onChange={e => onVariantValueChange(i, 'buyPrice', e.target.value)}
														/>
													</Td>
													<Td>
														<Input
															w='full'
															size='sm'
															value={item?.price}
															name='price'
															onChange={e => onVariantValueChange(i, 'price', e.target.value)}
														/>
													</Td>
													<Td>
														<Input
															w='full'
															size='sm'
															value={item?.barcode}
															name='barcode'
															onChange={e => onVariantValueChange(i, 'barcode', e.target.value)}
														/>
													</Td>
													<Td>
														<Input
															w='full'
															size='sm'
															value={item?.sku}
															name='sku'
															onChange={e => onVariantValueChange(i, 'sku', e.target.value)}
														/>
													</Td>
													<Td w='100px'>
														<VImageArray
															value={normalizeImages(item?.images)}
															tileSize='72px'
															limit={limit}
															isDisabled={isDisabled}
															onChange={(payload: any, action?: string) =>
																onVariantImagesChange(i, payload, action)
															}
														/>
													</Td>
												</Tr>
											))}
										</Tbody>
									</Table>
								</TableContainer>

								<Stack
									display={{ base: 'flex', lg: 'none' }}
									w='full'
									gap={4}>
									{value?.map((item: any, i: number) => (
										<Box
											key={i}
											w='full'
											borderWidth={1}
											borderRadius={radius?.MODAL}
											p={4}>
											<Heading
												size='xs'
												mb={3}>
												{item?.name}
											</Heading>
											<Grid
												gridTemplateColumns={{ base: '1fr 1fr', sm: '1fr 1fr 1fr 1fr' }}
												gap={3}>
												{variantFields.map(field => (
													<Box key={field.key}>
														<Text
															fontSize='11px'
															fontWeight='600'
															mb={1}
															color='gray.500'>
															{field.label}
														</Text>
														<Input
															size='sm'
															w='full'
															value={item?.[field.key] ?? ''}
															name={field.key}
															onChange={e => onVariantValueChange(i, field.key, e.target.value)}
														/>
													</Box>
												))}
											</Grid>
											<Box mt={4}>
												<VImageArray
													label='Images'
													value={normalizeImages(item?.images)}
													tileSize='88px'
													limit={limit}
													isDisabled={isDisabled}
													onChange={(payload: any, action?: string) =>
														onVariantImagesChange(i, payload, action)
													}
												/>
											</Box>
										</Box>
									))}
								</Stack>
														</Flex>
						</Column>
					</Flex>
				</Column>

				{helper && <HelperText>{helper}</HelperText>}
			</Stack>
		</FormControl>
	);
};

export default VVariant;
