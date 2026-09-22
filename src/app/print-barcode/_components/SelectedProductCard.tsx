import { FC } from 'react';
import { Box, Button, HStack, Text, Badge, Input } from '@chakra-ui/react';
import { getBarcodeValue, formatProductTitle } from '../_utils/barcodePrint';

interface SelectedProductCardProps {
	product: any;
	quantity: number;
	onQuantityChange: (quantity: number) => void;
	onRemove: () => void;
}

const SelectedProductCard: FC<SelectedProductCardProps> = ({
	product,
	quantity,
	onQuantityChange,
	onRemove,
}) => {
	const barcode = getBarcodeValue(product);
	const title = formatProductTitle(product.variantName);

	return (
		<Box
			p={3}
			bg='gray.50'
			_dark={{ bg: 'gray.700' }}
			borderRadius='md'
			position='relative'>
			<Box position='absolute' top={2} right={2}>
				<Button size='xs' colorScheme='red' variant='ghost' onClick={onRemove}>
					🗑️
				</Button>
			</Box>
			<Text fontWeight='bold' pr={6} noOfLines={2} fontSize='sm'>
				{title}
			</Text>
			<HStack mt={2} justify='space-between' align='center'>
				<HStack>
					<Badge colorScheme='purple'>{barcode}</Badge>
					<Badge colorScheme='green'>৳{product.variantPrice?.toLocaleString()}</Badge>
				</HStack>
				<HStack w='100px'>
					<Text fontSize='xs'>Qty:</Text>
					<Input
						size='sm'
						type='number'
						min={1}
						value={quantity}
						onChange={e => onQuantityChange(parseInt(e.target.value))}
						bg='white'
						_dark={{ bg: 'gray.800' }}
					/>
				</HStack>
			</HStack>
		</Box>
	);
};

export default SelectedProductCard;
