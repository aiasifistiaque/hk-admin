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
	const [transferredQuantity, setTransferredQuantity] = useState(
		item?.transferredQuantity !== undefined ? item.transferredQuantity : 1
	);

	useEffect(() => {
		if (item?.transferredQuantity !== undefined) {
			setTransferredQuantity(item.transferredQuantity);
		}
	}, [item?.transferredQuantity]);

	const handleQty = (e: any) => {
		const val = e.target.value;
		setTransferredQuantity(val);
		setItem({
			transferredQuantity: val,
			item: item,
		});
	};

	const inHandStock = item?.inHand !== undefined ? item.inHand : item?.qty ?? 0;

	if (isMobile)
		return (
			<RowContainerBase>
				<Td heading='#'>{i + 1}</Td>
				<Td heading='Product Name'>{item?.name}</Td>
				<Td heading='In Hand (From)'>{inHandStock}</Td>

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

			<TD>{inHandStock}</TD>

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
