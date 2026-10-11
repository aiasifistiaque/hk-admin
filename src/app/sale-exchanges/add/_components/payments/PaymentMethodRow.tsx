'use client';

import React, { FC } from 'react';
import { Flex, Text, Select, Input, IconButton, Skeleton, useColorModeValue } from '@chakra-ui/react';
import { FiTrash2 } from 'react-icons/fi';
import { PaymentEntry } from './types';

type PaymentMethodRowProps = {
	entry: PaymentEntry;
	onUpdate: (id: string, key: keyof PaymentEntry, value: any) => void;
	onRemove?: (id: string) => void;
	accounts: any[];
	isLoading: boolean;
	methodLabel: string;
	placeholderAccount?: string;
};

export const PaymentMethodRow: FC<PaymentMethodRowProps> = ({
	entry,
	onUpdate,
	onRemove,
	accounts,
	isLoading,
	methodLabel,
	placeholderAccount = 'Deposit To',
}) => {
	const labelColor = useColorModeValue('gray.700', 'gray.200');
	const borderColor = useColorModeValue('gray.200', 'gray.600');
	const focusBorder = useColorModeValue('teal.400', 'teal.300');

	React.useEffect(() => {
		if (!entry.account && accounts && accounts.length > 0 && entry.method === 'cash') {
			onUpdate(entry.id, 'account', accounts[0]._id);
		}
	}, [accounts, entry.account, entry.id, entry.method, onUpdate]);

	return (
		<Flex align='center' gap={3} w='full' my={2}>
			<Text minW='130px' fontSize='sm' fontWeight='500' color={labelColor}>
				{methodLabel}
			</Text>

			{isLoading ? (
				<Skeleton height='36px' flex={1} borderRadius='md' />
			) : (
				<Select
					size='sm'
					flex={1}
					borderRadius='md'
					borderColor={borderColor}
					focusBorderColor={focusBorder}
					value={entry.account}
					onChange={e => onUpdate(entry.id, 'account', e.target.value)}>
					<option value=''>{placeholderAccount}</option>
					{accounts?.map((acc: any) => (
						<option key={acc._id} value={acc._id}>
							{acc.name}
						</option>
					))}
				</Select>
			)}

			<Input
				type='number'
				size='sm'
				w='140px'
				borderRadius='md'
				borderColor={borderColor}
				focusBorderColor={focusBorder}
				placeholder='Amount'
				value={entry.amount || ''}
				onChange={e => onUpdate(entry.id, 'amount', e.target.value === '' ? 0 : Number(e.target.value))}
			/>

			{entry.isCustom && onRemove && (
				<IconButton
					aria-label='Remove payment row'
					icon={<FiTrash2 size={14} />}
					size='xs'
					variant='ghost'
					colorScheme='red'
					onClick={() => onRemove(entry.id)}
				/>
			)}
		</Flex>
	);
};
