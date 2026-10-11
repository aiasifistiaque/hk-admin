'use client';

import React, { FC } from 'react';
import { Box, Flex, Text, Badge, Select, Input, useColorModeValue } from '@chakra-ui/react';
import { CodDetails } from './types';

const COURIER_OPTIONS = [
	{ value: '', label: 'Select Courier' },
	{ value: 'steadfast', label: 'Steadfast' },
	{ value: 'pathao', label: 'Pathao' },
	{ value: 'redx', label: 'RedX' },
	{ value: 'ecourier', label: 'ECourier' },
];

type CashOnDeliverySectionProps = {
	cod: CodDetails;
	onUpdate: (key: keyof CodDetails, value: any) => void;
};

export const CashOnDeliverySection: FC<CashOnDeliverySectionProps> = ({ cod, onUpdate }) => {
	const bg = useColorModeValue('white', 'gray.800');
	const borderColor = useColorModeValue('gray.200', 'gray.700');
	const labelColor = useColorModeValue('gray.700', 'gray.200');
	const focusBorder = useColorModeValue('teal.400', 'teal.300');

	return (
		<Box bg={bg} p={5} borderRadius='md' border='1px solid' borderColor={borderColor} shadow='sm' mb={4}>
			<Badge variant='outline' colorScheme='blue' px={2.5} py={0.5} borderRadius='md' mb={3}>
				Cash On Delivery Details
			</Badge>

			<Flex align='center' gap={3} w='full' my={2}>
				<Text minW='130px' fontSize='sm' fontWeight='500' color={labelColor}>
					Courier
				</Text>
				<Select
					size='sm'
					flex={1}
					borderRadius='md'
					borderColor={borderColor}
					focusBorderColor={focusBorder}
					value={cod.courier}
					onChange={e => onUpdate('courier', e.target.value)}>
					{COURIER_OPTIONS.map(opt => (
						<option key={opt.value} value={opt.value}>
							{opt.label}
						</option>
					))}
				</Select>
				<Input
					type='number'
					size='sm'
					w='140px'
					borderRadius='md'
					borderColor={borderColor}
					focusBorderColor={focusBorder}
					placeholder='Cash on delivery Amount'
					value={cod.codAmount || ''}
					onChange={e => onUpdate('codAmount', e.target.value === '' ? 0 : Number(e.target.value))}
				/>
			</Flex>

			<Flex align='center' justify='flex-end' gap={3} w='full' mt={2}>
				<Text fontSize='sm' color={labelColor}>Courier Fee</Text>
				<Input
					type='number'
					size='sm'
					w='140px'
					borderRadius='md'
					borderColor={borderColor}
					focusBorderColor={focusBorder}
					placeholder='Courier Fee'
					value={cod.courierFee || ''}
					onChange={e => onUpdate('courierFee', e.target.value === '' ? 0 : Number(e.target.value))}
				/>
			</Flex>
		</Box>
	);
};
