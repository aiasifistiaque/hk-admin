import { FC, useEffect, useState } from 'react';
import { Box, Tr, Td as TD, useToast } from '@chakra-ui/react';
import { CustomTd as Td, RowContainerBase, Icon } from '@/components/library';
import InputElement from '@/components/library/utils/inputs/input-components/InputElement';

type TransferProductProps = {
	item: any;
	i: number;
	setItem: any;
	deleteItem: any;
	isMobile?: boolean;
};

const TransferProduct: FC<TransferProductProps> = ({ item, i, setItem, isMobile, deleteItem }) => {
	const [qty, setQty] = useState(1);
	const toast = useToast();

	useEffect(() => {
		setQty(item?.qty || 1);
	}, []);

	const handleQty = (e: any) => {
		const newQty = Number(e.target.value);
		if (newQty < 0) {
			return;
		}
		if (newQty > item.totalStock) {
			toast({
				title: `Quantity cannot be greater than available stock (${item?.totalStock})`,
				status: 'error',
				duration: 3000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}
		setQty(newQty);
		setItem({ item, qty: newQty });
	};

	if (isMobile) {
		return (
			<RowContainerBase>
				<Td heading='#'>{i + 1}.</Td>
				<Td heading='Item'>{item?.name}</Td>
				<Td heading='Available Stock In'>{item?.totalStock} pcs.</Td>
				<Td heading='Transferred Quantity'>
					<InputElement
						size='xs'
						type='number'
						value={qty}
						onChange={handleQty}
						w='100px'
					/>
				</Td>
				<Td>
					<Box cursor='pointer' onClick={() => deleteItem(item?._id)}>
						<Icon name='delete' />
					</Box>
				</Td>
			</RowContainerBase>
		);
	}

	return (
		<Tr h='2.5rem'>
			<TD width="40px">{i + 1}.</TD>
			<TD>{item?.name}</TD>
			<TD isNumeric width="150px">{item?.totalStock} pcs.</TD>
			<TD isNumeric width="150px">
				<InputElement
					size='xs'
					type='number'
					value={qty}
					onChange={handleQty}
					w='100px'
					mx="auto"
				/>
				<span style={{ marginLeft: '8px', fontSize: '12px' }}>pcs.</span>
			</TD>
			<TD width="60px">
				<Box cursor='pointer' onClick={() => deleteItem(item?._id)} color="red.500">
					<Icon name='delete' />
				</Box>
			</TD>
		</Tr>
	);
};

export default TransferProduct;
