'use client';

import React, { FC } from 'react';
import { Box, Button, Table, Tbody, Td, Thead, Tr } from '@chakra-ui/react';
import { TableContainer, Title, useGetAllQuery } from '@/components/library';
import DynamicCreateModal from '../../modals/CreateModal/DynamicCreateModal';
import ChartTableRow from './ChartTableRow';
import ChartTableSkeleton from './ChartTableSkeleton';

type ChartTableProps = {
	title: string;
	type: string;
	addButtonText?: string;
	onAdd?: () => void;
	path?: string;
	filters?: any;
	showBalance?: boolean;
	showAction?: boolean;
};

const ChartTable: FC<ChartTableProps> = ({
	title,
	type,
	showBalance,
	showAction = true,
	path = 'assets',
	filters,
	addButtonText,
	onAdd,
}) => {
	const { data, isLoading } = useGetAllQuery({
		path: path || 'account',
		limit: '999',
		filters,
	});

	const colSpan = 1 + (showBalance ? 1 : 0) + (showAction ? 1 : 0);

	return (
		<Box mb={6} borderRadius='4px' overflow='hidden'>
			<TableContainer>
				<Table size='sm'>
					<Thead py={2} bg='container.dark'>
						<Tr bg='inherit'>
							<Title py={2} bg='inherit' color='white'>{title}</Title>
							{showBalance && (
								<Title py={2} bg='inherit' color='white' textAlign='center'>
									Current Balance(৳)
								</Title>
							)}
							{showAction && (
								<Title py={2} bg='inherit' color='white' textAlign='right' pr={4}>
									Action
								</Title>
							)}
						</Tr>
					</Thead>
					<Tbody _dark={{ bg: 'container.dark' }}>
						{isLoading ? (
							<ChartTableSkeleton showBalance={showBalance} showAction={showAction} />
						) : data?.doc && data.doc.length > 0 ? (
							data.doc.map((account: any) => (
								<ChartTableRow
									key={account._id}
									account={account}
									path={path}
									showBalance={showBalance}
									showAction={showAction}
									readonlyFields={['category']}
								/>
							))
						) : (
							<Tr>
								<Td colSpan={colSpan} textAlign='center' py={4} color='gray.500'>
									No accounts found
								</Td>
							</Tr>
						)}
					</Tbody>
				</Table>
			</TableContainer>

			{addButtonText && (
				<DynamicCreateModal
					path={path || ''}
					title={`Add New ${title}`}
					readonlyFields={['category']}
					populate={filters}>
					<Button my={3} size='sm' onClick={onAdd}>
						{addButtonText}
					</Button>
				</DynamicCreateModal>
			)}
		</Box>
	);
};

export default ChartTable;
