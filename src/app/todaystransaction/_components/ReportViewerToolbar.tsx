'use client';

import React from 'react';
import { Flex, IconButton, Input, Select, Text, HStack, Menu, MenuButton, MenuList, MenuItem } from '@chakra-ui/react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RotateCw, Printer, Save, ChevronDown, FileText, FileSpreadsheet } from 'lucide-react';

type Props = {
	page: number; zoom: number; setZoom: (v: number) => void;
	searchTerm: string; setSearchTerm: (v: string) => void;
	onRefresh: () => void; onPrint: () => void;
	onExportWord: () => void; onExportPdf: () => void; onExportExcel: () => void;
	isExporting?: boolean;
};

export const ReportViewerToolbar: React.FC<Props> = ({
	page, zoom, setZoom, searchTerm, setSearchTerm, onRefresh, onPrint,
	onExportWord, onExportPdf, onExportExcel, isExporting,
}) => (
	<Flex
		py={2} px={3} bg='gray.100' border='1px solid' borderColor='gray.300'
		_dark={{ bg: 'gray.800', borderColor: 'gray.700' }}
		justifyContent='space-between' alignItems='center' wrap='wrap' gap={2}
	>
		<HStack spacing={1}>
			<IconButton aria-label='First' size='xs' variant='ghost' icon={<ChevronsLeft size={16} />} isDisabled />
			<IconButton aria-label='Prev' size='xs' variant='ghost' icon={<ChevronLeft size={16} />} isDisabled />
			<Text fontSize='xs' px={2} border='1px solid' borderColor='gray.300' bg='white' _dark={{ bg: 'gray.700', borderColor: 'gray.600' }}>
				{page} of 1
			</Text>
			<IconButton aria-label='Next' size='xs' variant='ghost' icon={<ChevronRight size={16} />} isDisabled />
			<IconButton aria-label='Last' size='xs' variant='ghost' icon={<ChevronsRight size={16} />} isDisabled />
			<IconButton aria-label='Refresh' size='xs' variant='ghost' icon={<RotateCw size={14} />} onClick={onRefresh} />
			<Select size='xs' w='85px' value={zoom} bg='white' _dark={{ bg: 'gray.700' }} onChange={(e) => setZoom(Number(e.target.value))}>
				<option value={75}>75%</option>
				<option value={100}>100%</option>
				<option value={125}>125%</option>
				<option value={150}>150%</option>
			</Select>

			<Menu>
				<MenuButton as={IconButton} aria-label='Save' size='xs' variant='outline' bg='white' _dark={{ bg: 'gray.700' }} isLoading={isExporting} icon={
					<HStack spacing={0.5}><Save size={13} /><ChevronDown size={11} /></HStack>
				} />
				<MenuList minW='130px' py={1} fontSize='xs' zIndex={10}>
					<MenuItem icon={<FileText size={14} />} onClick={onExportWord}>Word</MenuItem>
					<MenuItem icon={<FileText size={14} />} onClick={onExportPdf}>PDF</MenuItem>
					<MenuItem icon={<FileSpreadsheet size={14} />} onClick={onExportExcel}>Excel</MenuItem>
				</MenuList>
			</Menu>

			<IconButton aria-label='Print' size='xs' variant='ghost' icon={<Printer size={15} />} onClick={onPrint} />
		</HStack>

		<HStack spacing={1}>
			<Input
				size='xs' w='130px' bg='white' _dark={{ bg: 'gray.700' }}
				placeholder='Find' value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
			/>
			<Text fontSize='xs' color='gray.600' _dark={{ color: 'gray.400' }} cursor='pointer'>| Next</Text>
		</HStack>
	</Flex>
);

export default ReportViewerToolbar;
