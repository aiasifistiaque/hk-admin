'use client';

import React from 'react';
import { Box } from '@chakra-ui/react';
import ReportDocumentHeader from './ReportDocumentHeader';
import ReportSalesTable from './ReportSalesTable';

type Props = {
	zoom: number;
	date: string;
	rows: any[];
	totalAmount: number;
};

export const ReportDocumentSheet: React.FC<Props> = ({ zoom, date, rows, totalAmount }) => (
	<Box
		w='full'
		overflowX='auto'
		py={6}
		display='flex'
		justifyContent='center'
		bg='gray.50'
		_dark={{ bg: 'gray.950' }}
	>
		<Box
			id='printable-report'
			w='full'
			maxW='850px'
			minH='600px'
			p={8}
			bg='white'
			border='1px solid'
			borderColor='gray.200'
			_dark={{ bg: 'gray.900', borderColor: 'gray.700' }}
			boxShadow='md'
			transform={`scale(${zoom / 100})`}
			transformOrigin='top center'
			transition='transform 0.2s ease-in-out'
		>
			<ReportDocumentHeader date={date} />
			<ReportSalesTable rows={rows} totalAmount={totalAmount} />
		</Box>
	</Box>
);

export default ReportDocumentSheet;
