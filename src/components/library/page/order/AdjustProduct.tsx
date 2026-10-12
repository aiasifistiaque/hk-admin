import { FC, useEffect, useState } from 'react';
import { CustomTd as Td, RowContainerBase, Icon } from '../..';
import { Box, Tr, Td as TD } from '@chakra-ui/react';
import AdjustedQtyInput from './AdjustedQtyInput';
type PurchaseProductProps = {
	item: any;
	i: number;
	setItem: any;
	deleteItem: any;
	viewOnly?: boolean;
	isMobile?: boolean;
};

const AdjustProduct: FC<PurchaseProductProps> = ({ item, i, setItem, isMobile, deleteItem }) => {
	const rawAdjusted = Number(item?.adjustedQty) || 0;
	const [adjustedValue, setAdjustedValue] = useState<string | number>(Math.abs(rawAdjusted));
	const [isAdd, setIsAdd] = useState<boolean>(rawAdjusted >= 0);

	useEffect(() => {
		const currentRaw = Number(item?.adjustedQty) || 0;
		setAdjustedValue(Math.abs(currentRaw));
		setIsAdd(currentRaw >= 0);
	}, [item?._id]);

	const inHand = Number(item?.qty) || 0;
	const numericAdjusted = adjustedValue === '' ? 0 : Math.max(0, Number(adjustedValue) || 0);
	const newInHand = isAdd ? inHand + numericAdjusted : Math.max(0, inHand - numericAdjusted);

	const syncItem = (nextVal: string | number, nextIsAdd: boolean) => {
		const nextNum = nextVal === '' ? 0 : Math.max(0, Number(nextVal) || 0);
		const computedNewInHand = nextIsAdd ? inHand + nextNum : Math.max(0, inHand - nextNum);
		const signedAdjusted = nextIsAdd ? nextNum : -nextNum;

		setItem({
			adjustmentQty: computedNewInHand,
			adjustedQty: signedAdjusted,
			item,
		});
	};

	const handleValueChange = (val: string) => {
		setAdjustedValue(val);
		syncItem(val, isAdd);
	};

	const handleToggleMode = () => {
		const nextIsAdd = !isAdd;
		setIsAdd(nextIsAdd);
		syncItem(adjustedValue, nextIsAdd);
	};

	if (isMobile) {
		return (
			<RowContainerBase>
				<Td heading='#'>{i + 1}</Td>
				<Td heading='Product Name'>{item?.name}</Td>
				<Td heading='In Hand'>{inHand}</Td>
				<Td heading='New In Hand'>{newInHand}</Td>
				<Td heading='Adjusted Qty'>
					<AdjustedQtyInput
						value={adjustedValue}
						isAdd={isAdd}
						onChange={handleValueChange}
						onToggle={handleToggleMode}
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
			<TD>{i + 1}</TD>
			<TD>{item?.name}</TD>
			<TD>{inHand}</TD>
			<TD fontWeight='600'>{newInHand}</TD>
			<TD>
				<AdjustedQtyInput
					value={adjustedValue}
					isAdd={isAdd}
					onChange={handleValueChange}
					onToggle={handleToggleMode}
				/>
			</TD>
			<TD>
				<Box cursor='pointer' onClick={() => deleteItem(item?._id)}>
					<Icon name='delete' />
				</Box>
			</TD>
		</Tr>
	);
};

export default AdjustProduct;
