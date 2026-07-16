import { FC, useEffect, useState } from 'react';
import { CustomTd as Td, RowContainerBase, Icon } from '../..';
import { Box, Tr, Td as TD, Text, Flex } from '@chakra-ui/react';
import InputElement from '../../utils/inputs/input-components/InputElement';

type ProductionProductProps = {
	item: any;
	i: number;
	setItem: any;
	deleteItem: any;
	isMobile?: boolean;
};

const ProductionProduct: FC<ProductionProductProps> = ({ item, i, setItem, isMobile, deleteItem }) => {
	const [quantity, setQuantity] = useState(1);

	useEffect(() => {
		setQuantity(item?.qty || 1);
	}, [item]);

	const handleQty = (e: any) => {
		setQuantity(e.target.value);
		setItem({
			...item,
			qty: e.target.value,
		});
	};

	if (isMobile)
		return (
			<RowContainerBase>
				<Td heading='#'>{i + 1}</Td>
				<Td heading='Item Name'>{item?.name || item?.item?.name}</Td>

				<Td heading='Quantity'>
					<Flex align="center" gap={2}>
						<InputElement
							size='sm'
							type='number'
							value={quantity}
							onChange={handleQty}
							w='100px'
						/>
						<Text fontSize="sm" color="gray.500" fontStyle="italic">pcs.</Text>
					</Flex>
				</Td>

				<Td>
					<Box
						cursor='pointer'
						color="red.400"
						onClick={() => deleteItem(item?._id)}>
						<Icon name='delete' />
					</Box>
				</Td>
			</RowContainerBase>
		);
	return (
		<Tr h='3rem' borderBottom="1px solid" borderColor="gray.200">
			<TD py={3}>{item?.name || item?.item?.name}</TD>

			<TD py={3}>
				<Flex align="center" gap={2}>
					<InputElement
						size='sm'
						type='number'
						value={quantity}
						onChange={handleQty}
						w='100px'
					/>
					<Text fontSize="sm" color="gray.500" fontStyle="italic">pcs.</Text>
				</Flex>
			</TD>

			<TD py={3} textAlign="right">
				<Box
					display="inline-block"
					cursor='pointer'
					color="red.400"
					onClick={() => deleteItem(item?._id)}>
					<Icon name='delete' />
				</Box>
			</TD>
		</Tr>
	);
};

export default ProductionProduct;
