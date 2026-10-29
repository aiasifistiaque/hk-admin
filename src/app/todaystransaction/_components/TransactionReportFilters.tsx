'use client';

import React from 'react';
import { Flex, Select, Input, Button, FormControl, FormErrorMessage } from '@chakra-ui/react';

type Props = {
	dateRange: 'today' | 'yesterday' | 'custom';
	setDateRange: (val: any) => void;
	customDate: string;
	setCustomDate: (val: string) => void;
	selectedOutlet: string;
	setSelectedOutlet: (val: string) => void;
	dateError: string | null;
	setDateError: (val: string | null) => void;
	outlets: any[];
	isGenerating: boolean;
	onGenerate: () => void;
	onPrint: () => void;
	onCancel: () => void;
};

export const TransactionReportFilters: React.FC<Props> = ({
	dateRange, setDateRange, customDate, setCustomDate, selectedOutlet,
	setSelectedOutlet, dateError, setDateError, outlets, isGenerating,
	onGenerate, onPrint, onCancel,
}) => (
	<Flex direction='column' gap={4} pb={4} borderBottom='1px solid' borderColor='border.light' _dark={{ borderColor: 'border.dark' }}>
		<Flex wrap='wrap' gap={4} alignItems='flex-start'>
			<Select
				w='180px' size='sm' variant='flushed' value={dateRange}
				onChange={(e: any) => { setDateRange(e.target.value); if (dateError) setDateError(null); }}
			>
				<option value='today'>Today</option>
				<option value='yesterday'>Yesterday</option>
				<option value='custom'>Custom Date</option>
			</Select>

			{dateRange === 'custom' && (
				<FormControl isInvalid={!!dateError} w='180px'>
					<Input
						size='sm' type='date' variant='flushed' placeholder='Enter date'
						value={customDate}
						onChange={(e) => { setCustomDate(e.target.value); if (dateError) setDateError(null); }}
					/>
					{dateError && <FormErrorMessage fontSize='xs'>{dateError}</FormErrorMessage>}
				</FormControl>
			)}

			<Select
				w='200px' size='sm' variant='flushed' value={selectedOutlet}
				onChange={(e) => setSelectedOutlet(e.target.value)}
			>
				<option value='all'>All Outlet</option>
				{outlets?.map((outlet) => (
					<option key={outlet._id} value={outlet._id}>{outlet.name}</option>
				))}
			</Select>
		</Flex>

		<Flex gap={3} pt={2}>
			<Button size='sm' colorScheme='teal' px={6} isLoading={isGenerating} onClick={onGenerate}>
				Generate
			</Button>
			<Button size='sm' colorScheme='cyan' color='white' px={6} onClick={onPrint}>
				Print
			</Button>
			<Button size='sm' colorScheme='red' px={6} onClick={onCancel}>
				Cancel
			</Button>
		</Flex>
	</Flex>
);

export default TransactionReportFilters;
