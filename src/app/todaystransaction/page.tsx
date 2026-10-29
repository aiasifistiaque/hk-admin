'use client';

import React from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Column, Layout } from '@/components/library';
import { useTodaysTransactionReport } from './_hooks/useTodaysTransactionReport';
import {
	TransactionReportFilters,
	ReportViewerToolbar,
	ReportDocumentSheet,
	ReportLoadingSkeleton,
} from './_components';

export default function TodaysTransactionReportPage() {
	const {
		dateRange, setDateRange, customDate, setCustomDate, selectedOutlet, setSelectedOutlet,
		dateError, setDateError, zoom, setZoom, page, searchTerm, setSearchTerm, outlets,
		reportData, isReportFetching, filteredRows, totalAmount, isExporting, hasGenerated,
		handleGenerate, handleCancel, handlePrint, handleExportPdf, handleExportWord, handleExportExcel,
		refetch,
	} = useTodaysTransactionReport();

	return (
		<Layout title='Transaction Report'>
			<Column my={4} gap={4}>
				<TransactionReportFilters
					dateRange={dateRange} setDateRange={setDateRange} customDate={customDate}
					setCustomDate={setCustomDate} selectedOutlet={selectedOutlet}
					setSelectedOutlet={setSelectedOutlet} dateError={dateError} setDateError={setDateError}
					outlets={outlets} isGenerating={isReportFetching} onGenerate={handleGenerate}
					onPrint={handlePrint} onCancel={handleCancel}
				/>

				<Box border='1px solid' borderColor='gray.200' _dark={{ borderColor: 'gray.700' }} borderRadius='sm' overflow='hidden'>
					<ReportViewerToolbar
						page={page} zoom={zoom} setZoom={setZoom} searchTerm={searchTerm}
						setSearchTerm={setSearchTerm} onRefresh={refetch} onPrint={handlePrint}
						onExportWord={handleExportWord} onExportPdf={handleExportPdf}
						onExportExcel={handleExportExcel} isExporting={isExporting}
					/>

					{isReportFetching ? (
						<Box p={6} display='flex' justifyContent='center'><ReportLoadingSkeleton /></Box>
					) : hasGenerated ? (
						<ReportDocumentSheet
							zoom={zoom} date={reportData?.date || customDate}
							rows={filteredRows} totalAmount={totalAmount}
						/>
					) : (
						<Flex minH='400px' justify='center' align='center' bg='white' _dark={{ bg: 'gray.900' }}>
							<Text fontSize='sm' color='gray.400'>Click Generate to create and preview the transaction report.</Text>
						</Flex>
					)}
				</Box>
			</Column>
		</Layout>
	);
}
