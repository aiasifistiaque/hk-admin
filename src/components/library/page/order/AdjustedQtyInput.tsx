'use client';
import React, { FC } from 'react';
import { HStack, IconButton, Tooltip } from '@chakra-ui/react';
import { LuPlus, LuMinus } from 'react-icons/lu';
import InputElement from '../../utils/inputs/input-components/InputElement';

type AdjustedQtyInputProps = {
	value: string | number;
	isAdd: boolean;
	onChange: (val: string) => void;
	onToggle: () => void;
};

const AdjustedQtyInput: FC<AdjustedQtyInputProps> = ({
	value,
	isAdd,
	onChange,
	onToggle,
}) => {
	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const raw = e.target.value;
		if (raw.startsWith('-')) {
			if (isAdd) onToggle();
			onChange(raw.replace(/^-/, ''));
		} else if (raw.startsWith('+')) {
			if (!isAdd) onToggle();
			onChange(raw.replace(/^\+/, ''));
		} else {
			onChange(raw);
		}
	};

	return (
		<HStack spacing={2} align='center'>
			<InputElement
				size='xs'
				type='number'
				min='0'
				value={value}
				onChange={handleInputChange}
				w='75px'
				textAlign='center'
			/>
			<Tooltip
				label={isAdd ? 'Click to decrease (-)' : 'Click to increase (+)'}
				placement='top'
				hasArrow>
				<IconButton
					aria-label={isAdd ? 'Increase quantity' : 'Decrease quantity'}
					icon={isAdd ? <LuPlus size={14} /> : <LuMinus size={14} />}
					size='xs'
					borderRadius='full'
					w='26px'
					h='26px'
					minW='26px'
					bg='teal.500'
					color='white'
					_hover={{ bg: 'teal.600', transform: 'scale(1.08)' }}
					_active={{ transform: 'scale(0.95)' }}
					transition='all 0.15s ease'
					onClick={onToggle}
				/>
			</Tooltip>
		</HStack>
	);
};

export default AdjustedQtyInput;
