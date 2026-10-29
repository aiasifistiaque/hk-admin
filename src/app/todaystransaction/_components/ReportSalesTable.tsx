'use client';

import React from 'react';
import { Box, Table, Thead, Tbody, Tr, Th, Td, Text } from '@chakra-ui/react';

type Props = {
	rows: any[];
	totalAmount: number;
};

export const ReportSalesTable: React.FC<Props> = ({ rows, totalAmount }) => (
	<Box w='full'>
		<Text fontSize='sm' fontWeight='bold' mb={2}>
			Sales
		</Text>
		<Table size='sm' variant='simple' border='1px solid' borderColor='gray.300' _dark={{ borderColor: 'gray.600' }}>
			<Thead bg='gray.50' _dark={{ bg: 'gray.800' }}>
				<Tr>
					<Th border='1px solid' borderColor='gray.300' py={2} textTransform='none' fontSize='xs' fontWeight='bold'>
						Slip No
					</Th>
					<Th border='1px solid' borderColor='gray.300' py={2} textTransform='none' fontSize='xs' fontWeight='bold'>
						Customer Name
					</Th>
					<Th border='1px solid' borderColor='gray.300' py={2} textAlign='right' textTransform='none' fontSize='xs' fontWeight='bold'>
						Amount(৳)
					</Th>
				</Tr>
			</Thead>
			<Tbody>
				{rows.length === 0 ? (
					<Tr>
						<Td colSpan={3} textAlign='center' py={4} color='gray.500'>
							No transaction records found for this period
						</Td>
					</Tr>
				) : (
					rows.map((row) => (
						<Tr key={row._id} _hover={{ bg: 'gray.50' }}>
							<Td border='1px solid' borderColor='gray.300' py={2} fontSize='xs'>
								{row.slipNo}
							</Td>
							<Td border='1px solid' borderColor='gray.300' py={2} fontSize='xs'>
								{row.customerName}
							</Td>
							<Td border='1px solid' borderColor='gray.300' py={2} textAlign='right' fontSize='xs'>
								{Number(row.amount).toFixed(2)}
							</Td>
						</Tr>
					))
				)}
				<Tr fontWeight='bold'>
					<Td colSpan={2} border='1px solid' borderColor='gray.300' py={2} textAlign='right' fontSize='xs'>
						Total(৳)
					</Td>
					<Td border='1px solid' borderColor='gray.300' py={2} textAlign='right' fontSize='xs'>
						{Number(totalAmount).toFixed(2)}
					</Td>
				</Tr>
			</Tbody>
		</Table>
	</Box>
);

export default ReportSalesTable;

