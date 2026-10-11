'use client';

import React, { FC } from 'react';
import { Td, Tr, useColorModeValue } from '@chakra-ui/react';
import ChartTableActions from './ChartTableActions';

type ChartTableRowProps = {
	account: any;
	path: string;
	showBalance?: boolean;
	showAction?: boolean;
	readonlyFields?: string[];
};

const ChartTableRow: FC<ChartTableRowProps> = ({
	account,
	path,
	showBalance,
	showAction = true,
	readonlyFields = ['category'],
}) => {
	const hoverBg = useColorModeValue('blackAlpha.50', 'whiteAlpha.50');

	return (
		<Tr _hover={{ bg: hoverBg }} transition='background 0.2s ease'>
			<Td fontWeight='400'>{account.name}</Td>
			{showBalance && (
				<Td textAlign='center'>
					{(account.amount ?? account.openingBalance)?.toLocaleString() || '0.00'}
				</Td>
			)}
			{showAction && (
				<Td textAlign='right' pr={4}>
					<ChartTableActions
						path={path}
						account={account}
						readonlyFields={readonlyFields}
					/>
				</Td>
			)}
		</Tr>
	);
};

export default ChartTableRow;
