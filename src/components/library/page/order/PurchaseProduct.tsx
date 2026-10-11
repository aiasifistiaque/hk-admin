import { FC, useEffect } from 'react';
import { useState } from 'react';

import { CustomTd as Td, RowContainerBase, Icon, useCustomToast, JsonView } from '../..';
import { Box, Tr, Td as TD, useToast } from '@chakra-ui/react';
import InputElement from '../../utils/inputs/input-components/InputElement';

type PurchaseProductProps = {
	item: any;
	i: number;
	setItem: any;
	deleteItem: any;
	viewOnly?: boolean;
	isMobile?: boolean;
};

const PurchaseProduct: FC<PurchaseProductProps> = ({ item, i, setItem, isMobile, deleteItem }) => {
	const [qty, setQty] = useState(1);
	const [price, setPrice] = useState(0);

	const toast = useToast();

	useEffect(() => {
		setQty(item?.qty);
		setPrice(item?.price);
	}, []);

	const handlePrice = (e: any) => {
		setPrice(e.target.value);
		setItem({ price: e.target.value, item, qty });
	};

	const handleReturnQty = (e: any) => {
		if (e.target.value < 0) {
			return;
		}
		if (e.target.value > item.totalStock) {
			toast({
				title: `Quantity Can not be greater than available stock, available stock: ${item?.totalStock}`,
				description: '',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}
		setQty(e.target.value);
		setItem({ price: price, item, qty: e.target.value });
	};

	if (isMobile)
		return (
			<RowContainerBase>
				<Td heading='#'>{i + 1}</Td>
				<Td heading='Product Name'>{item?.name}</Td>

				<Td heading='Qty'>
					<InputElement
						size='xs'
						type='number'
						value={qty}
						onChange={handleReturnQty}
						w='100px'
					/>
				</Td>

				<Td heading='Cost Price'>
					<InputElement
						size='xs'
						type='number'
						value={price}
						onChange={handlePrice}
						w='100px'
					/>
				</Td>
				<Td
					isNumeric
					heading='SubTotal'>
					{item?.subTotal}
				</Td>

				<Td>
					<Box
						cursor='pointer'
						onClick={() => deleteItem(item?._id)}>
						<Icon name='delete' />
					</Box>
				</Td>
			</RowContainerBase>
		);
	return (
		<Tr h='2.5rem'>
			<TD>{i + 1}</TD>
			<TD>{item?.name}</TD>
			{/* <TD>
				<JsonView data={item} />
			</TD> */}

			<TD>
				<InputElement
					size='xs'
					type='number'
					value={qty}
					onChange={handleReturnQty}
					w='100px'
				/>
			</TD>

			<TD>
				<InputElement
					size='xs'
					type='number'
					value={price}
					onChange={handlePrice}
					w='100px'
				/>
			</TD>
			<TD isNumeric>{item?.subTotal}</TD>

			<TD>
				<Box
					cursor='pointer'
					onClick={() => deleteItem(item?._id, item?.variantId)}>
					<Icon name='delete' />
				</Box>
			</TD>
		</Tr>
	);
};

export default PurchaseProduct;
