import { FC, useEffect, useState } from 'react';

import { CustomTd as Td, RowContainerBase, Icon } from '../..';
import { Box, Tr, Td as TD } from '@chakra-ui/react';
import InputElement from '../../utils/inputs/input-components/InputElement';

type TransferProductProps = {
	item: any;
	i: number;
	setItem: any;
	deleteItem: any;
	viewOnly?: boolean;
	isMobile?: boolean;
};

const TransferProduct: FC<TransferProductProps> = ({ item, i, setItem, isMobile, deleteItem }) => {
	const [qty, setQty] = useState(1);
	const [transferredQuantity, setTransferredQuantity] = useState(0);

	useEffect(() => {
		setQty(item?.qty);
		setTransferredQuantity(item?.transferredQuantity || 0);
	}, []);

	const handleQty = (e: any) => {
		setTransferredQuantity(e.target.value);
		setItem({
			transferredQuantity: e.target.value,
			item: item,
		});
	};

	if (isMobile)
		return (
			<RowContainerBase>
				<Td heading='#'>{i + 1}</Td>
				<Td heading='Product Name'>{item?.name}</Td>
				<Td heading='In Hand (From)'>{item?.qty}</Td>

				<Td heading='Transfer Qty'>
					<InputElement
						size='xs'
						type='number'
						value={transferredQuantity}
						onChange={handleQty}
						w='100px'
					/>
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

			<TD>{item?.qty}</TD>

			<TD>
				<InputElement
					size='xs'
					type='number'
					value={transferredQuantity}
					onChange={handleQty}
					w='100px'
				/>
			</TD>

			<TD>
				<Box
					cursor='pointer'
					onClick={() => deleteItem(item?._id)}>
					<Icon name='delete' />
				</Box>
			</TD>
		</Tr>
	);
};

export default TransferProduct;
