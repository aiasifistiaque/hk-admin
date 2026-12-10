'use client';

import { FC, useMemo, useState } from 'react';
import NextLink from 'next/link';
import { Box, Button, Flex, IconButton, Skeleton, Table, Text } from '@chakra-ui/react';
import { FileText, Pencil, Plus, Settings } from 'lucide-react';
import { Layout } from '@/components/library';
import { ErrorState } from '@/components/library/cl';
import { useGetAllQuery } from '@/components/library/store';
import { createPath, editPath, pagePath } from '@/components/library/config/lib/constants/panel';

/**
 * Mint Accounting's Chart of Accounts (backend docs/accounting AC-12; DiziCashier's /accounts): four type tabs, and
 * under each one a table per group — Name, Current Balance, Action (Mobile Bank also shows its Cash Out Balance) —
 * with "+ Add New <group>" opening the account form with the type and group filled in. DiziCashier's layout, Mint's
 * look: the header bars take the project theme's accent.
 */

type AccType = 'asset' | 'liability' | 'income' | 'expense';
type Group = { key: string; label: string; cashOut?: boolean };

const TYPES: { key: AccType; label: string; groups: Group[] }[] = [
	{
		key: 'asset',
		label: 'Asset',
		groups: [
			{ key: 'cash', label: 'Cash' },
			{ key: 'bank', label: 'Bank' },
			{ key: 'mobile_bank', label: 'Mobile Bank', cashOut: true },
			{ key: 'receivable', label: 'Receivable' },
			{ key: 'equipment', label: 'Equipment' },
			{ key: 'inventory', label: 'Inventory' },
		],
	},
	{
		key: 'liability',
		label: 'Liability',
		groups: [
			{ key: 'payable', label: 'Payable' },
			{ key: 'tax', label: 'Tax' },
			{ key: 'equity', label: 'Equity' },
		],
	},
	{
		key: 'income',
		label: 'Income',
		groups: [
			{ key: 'sales', label: 'Sales' },
			{ key: 'income', label: 'Income' },
			{ key: 'revenue', label: 'Revenue' },
		],
	},
	{
		key: 'expense',
		label: 'Expense',
		groups: [
			{ key: 'expense', label: 'Expense' },
			{ key: 'purchase', label: 'Purchase' },
			{ key: 'cost_of_sales', label: 'Cost Of Sales' },
			{ key: 'inventory_expense', label: 'Inventory' },
		],
	},
];

const amount = (n: any) => (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const GroupTable: FC<{ type: AccType; group: Group; rows: any[]; currency: string }> = ({ type, group, rows, currency }) => {
	const addHref = `${createPath('accounts')}?fill_type=${type}&fill_group=${group.key}`;
	return (
		<Box>
			<Table.Root
				size='sm'
				interactive>
				<Table.Header>
					<Table.Row
						bg='accent.solid'
						css={{ '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', py: 2, h: '36px', borderBottomWidth: 0 } }}>
						<Table.ColumnHeader w={group.cashOut ? '30%' : '45%'}>{group.label}</Table.ColumnHeader>
						<Table.ColumnHeader>Current Balance ({currency})</Table.ColumnHeader>
						{group.cashOut && <Table.ColumnHeader>Cash Out Balance ({currency})</Table.ColumnHeader>}
						<Table.ColumnHeader
							w='120px'
							textAlign='right'>
							Action
						</Table.ColumnHeader>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{rows.map(a => (
						<Table.Row
							key={a._id}
							css={{ '&:nth-of-type(even)': { bg: 'bg.subtle' } }}>
							<Table.Cell>
								<Text
									as='span'
									color={a.isActive === false ? 'fg.muted' : undefined}>
									{a.name}
								</Text>
								{a.isActive === false && (
									<Text
										as='span'
										ml={2}
										fontSize='xs'
										color='fg.muted'>
										(inactive)
									</Text>
								)}
							</Table.Cell>
							<Table.Cell fontVariantNumeric='tabular-nums'>{amount(a.balance)}</Table.Cell>
							{group.cashOut && <Table.Cell fontVariantNumeric='tabular-nums'>{amount(a.cashOutBalance)}</Table.Cell>}
							<Table.Cell textAlign='right'>
								<Flex
									gap={1}
									justify='flex-end'>
									<IconButton
										asChild
										size='xs'
										variant='ghost'
										aria-label={`Statement of ${a.name}`}
										title='Account statement'>
										<NextLink href={`/accounts/statement?account=${a._id}`}>
											<FileText />
										</NextLink>
									</IconButton>
									{/* The books post to system accounts themselves; their type and group stay as seeded. */}
									{!a.systemKey && (
										<IconButton
											asChild
											size='xs'
											variant='ghost'
											aria-label={`Edit ${a.name}`}
											title='Edit'>
											<NextLink href={editPath('accounts', a._id)}>
												<Pencil />
											</NextLink>
										</IconButton>
									)}
								</Flex>
							</Table.Cell>
						</Table.Row>
					))}
				</Table.Body>
			</Table.Root>
			<Button
				asChild
				size='xs'
				h='28px'
				px={3}
				fontSize='12px'
				mt={3}>
				<NextLink href={addHref}>
					<Plus size={13} /> Add New {group.label}
				</NextLink>
			</Button>
		</Box>
	);
};

const ChartOfAccountsPage: FC = () => {
	const [tab, setTab] = useState<AccType>('asset');
	const { data, isLoading, isError, refetch } = useGetAllQuery({ path: 'accounts', limit: 1000, sort: 'createdAt' });
	const { data: settings } = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const currency = settings?.doc?.[0]?.currency || '৳';

	const byGroup = useMemo(() => {
		const out: Record<string, any[]> = {};
		for (const a of data?.doc || []) (out[`${a.type}:${a.group}`] ||= []).push(a);
		return out;
	}, [data]);

	const current = TYPES.find(t => t.key === tab)!;

	return (
		<Layout
			title='Chart of Accounts'
			path='accounts'>
			<Flex
				direction='column'
				gap={6}
				pb={10}>
				<Flex
					align='center'
					justify='space-between'
					gap={4}
					pb={4}
					borderBottomWidth='1px'
					borderColor='border.muted'>
					<Text
						as='h1'
						fontSize='xl'
						fontWeight='600'>
						Chart of Accounts
					</Text>
					<Button
						asChild
						size='sm'
						variant='outline'>
						<NextLink href={pagePath('accounting-settings')}>
							Settings <Settings />
						</NextLink>
					</Button>
				</Flex>

				<Flex
					gap={2}
					flexWrap='wrap'>
					{TYPES.map(t => (
						<Button
							key={t.key}
							size='xs'
							h='30px'
							px={4}
							fontSize='12px'
							minW='80px'
							variant={t.key === tab ? 'solid' : 'outline'}
							onClick={() => setTab(t.key)}>
							{t.label}
						</Button>
					))}
				</Flex>

				{isError ? (
					<ErrorState
						message='Couldn’t load the accounts'
						onRetry={refetch}
					/>
				) : isLoading ? (
					<Flex
						direction='column'
						gap={6}>
						{[0, 1, 2].map(i => (
							<Skeleton
								key={i}
								h='140px'
								borderRadius='md'
							/>
						))}
					</Flex>
				) : (
					<Flex
						direction='column'
						gap={8}>
						{current.groups.map(g => (
							<GroupTable
								key={g.key}
								type={tab}
								group={g}
								rows={byGroup[`${tab}:${g.key}`] || []}
								currency={currency}
							/>
						))}
					</Flex>
				)}
			</Flex>
		</Layout>
	);
};

export default ChartOfAccountsPage;
