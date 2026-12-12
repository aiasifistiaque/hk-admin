'use client';

import { FC, useMemo, useState } from 'react';
import { Badge, Box, Button, Flex, Grid, Table, Text } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/library';
import { Crumbs } from '../cl';
import { HOME } from '../config/lib/constants/panel';
import { useGetAllQuery, useGetByIdQuery } from '@/components/library/store';
import { useGetAccountingReportRunQuery } from '../store/services/accountingApi';
import { useGetOpenDocsQuery } from '../store/services/paymentsApi';
import { dmy } from './orderUi';
import { money, num } from './productTools';

/**
 * A customer's or supplier's page (HK-22): who they are and what they owe, then four tabs: the ledger (statement with
 * the running balance), their sales / purchases, their payments, and the products they bought.
 */

const TABS = ['Ledger', 'Documents', 'Payments', 'Products'] as const;

const TraderPage: FC<{ kind: 'customers' | 'suppliers'; id: string }> = ({ kind, id }) => {
	const router = useRouter();
	const customer = kind === 'customers';
	const word = customer ? 'Customer' : 'Supplier';
	const docRoute = customer ? 'sales' : 'purchases';
	const payRoute = customer ? 'customerpayments' : 'supplierpayments';
	const field = customer ? 'customer' : 'supplier';
	const [tab, setTab] = useState<(typeof TABS)[number]>('Ledger');

	const trader = (useGetByIdQuery({ path: kind, id }) as any).data;
	const open = useGetOpenDocsQuery({ kind: customer ? 'customer' : 'supplier', id }).data;
	const ledger = useGetAccountingReportRunQuery(
		{ key: customer ? 'customer-statement' : 'supplier-statement', params: { trader: id, from: '2000-01-01', to: new Date().toISOString().slice(0, 10) } },
	).data as any;
	const docs = (useGetAllQuery({ path: docRoute, limit: 200, filters: { [field]: id } }) as any).data;
	const pays = (useGetAllQuery({ path: payRoute, limit: 200, filters: { [field]: id } }) as any).data;

	const bought = useMemo(() => {
		const m = new Map<string, { name: string; qty: number; amount: number; last: string }>();
		((docs?.doc || []) as any[]).forEach(d =>
			(d.items || []).forEach((l: any) => {
				const key = `${l._id}:${l.variantId || ''}`;
				const row = m.get(key) || { name: l.name, qty: 0, amount: 0, last: '' };
				row.qty += num(l.qty);
				row.amount += num(l.totalPrice ?? num(l.unitPrice) * num(l.qty));
				const when = d.orderDate || d.createdAt || '';
				if (when > row.last) row.last = when;
				m.set(key, row);
			})
		);
		return [...m.values()].sort((a, b) => b.amount - a.amount);
	}, [docs]);

	// How many records each tab holds; blank until that list has loaded.
	const counts: Record<string, number | undefined> = {
		Ledger: ledger ? ((ledger.rows || []) as any[]).filter(r => r.date).length : undefined,
		Documents: docs ? num(docs.total ?? docs.doc?.length) : undefined,
		Payments: pays ? num(pays.total ?? pays.doc?.length) : undefined,
		Products: docs ? bought.length : undefined,
	};

	const balance = open?.balance ?? num(trader?.balance);
	const owes = customer ? balance > 0 : balance < 0;

	const th = (children: any, right?: boolean) => <Table.ColumnHeader textAlign={right ? 'end' : undefined}>{children}</Table.ColumnHeader>;
	const td = (children: any, right?: boolean) => (
		<Table.Cell
			textAlign={right ? 'end' : undefined}
			fontVariantNumeric={right ? 'tabular-nums' : undefined}>
			{children}
		</Table.Cell>
	);
	const Box2: FC<{ children: any }> = ({ children }) => (
		<Box
			borderWidth='1px'
			borderColor='border'
			rounded='md'
			overflowX='auto'>
			{children}
		</Box>
	);

	return (
		<Layout
			title={trader?.name || word}
			path={`${kind}/${id}`}>
			<Flex
				direction='column'
				gap={5}
				pb={10}>
				<Crumbs
					data={[
						{ href: HOME, title: 'Home' },
						{ href: `/${kind}`, title: customer ? 'Customers' : 'Suppliers' },
						{ href: '', title: trader?.name || word },
					]}
				/>
				<Grid
					templateColumns={{ base: '1fr', md: '2fr 1fr' }}
					gap={4}>
					<Box
						borderWidth='1px'
						borderColor='border'
						rounded='md'
						p={4}>
						<Flex
							align='center'
							gap={3}
							wrap='wrap'>
							<Text
								fontSize='lg'
								fontWeight={600}>
								{trader?.name || '…'}
							</Text>
							{trader && (
								<Badge colorPalette={trader.isActive === false ? 'red' : 'green'}>{trader.isActive === false ? 'Inactive' : 'Active'}</Badge>
							)}
						</Flex>
						<Grid
							templateColumns='120px 1fr'
							rowGap={1}
							mt={2}
							fontSize='sm'>
							{trader?.contactPerson && (
								<>
									<Text color='fg.muted'>Contact person</Text>
									<Text>{trader.contactPerson}</Text>
								</>
							)}
							<Text color='fg.muted'>Contact No</Text>
							<Text>{trader?.phone || ''}</Text>
							{trader?.email && (
								<>
									<Text color='fg.muted'>Email</Text>
									<Text>{trader.email}</Text>
								</>
							)}
							{trader?.bin && (
								<>
									<Text color='fg.muted'>BIN</Text>
									<Text>{trader.bin}</Text>
								</>
							)}
							<Text color='fg.muted'>Address</Text>
							<Text>{trader?.addresses?.[0]?.address || trader?.address || ''}</Text>
						</Grid>
					</Box>
					<Box
						borderWidth='1px'
						borderColor='border'
						rounded='md'
						p={4}>
						<Text
							fontSize='xs'
							textTransform='uppercase'
							letterSpacing='wider'
							color='fg.muted'>
							Balance
						</Text>
						<Text
							fontSize='2xl'
							fontWeight={600}
							fontVariantNumeric='tabular-nums'
							color={balance === 0 ? 'fg' : owes ? 'red.500' : 'fg.success'}>
							{money(Math.abs(balance))}
						</Text>
						<Text
							fontSize='sm'
							color='fg.muted'>
							{balance === 0 ? 'Settled' : customer ? (balance > 0 ? 'They owe you' : 'You hold their advance') : balance > 0 ? 'You hold your advance with them' : 'You owe them'}
						</Text>
						{open && open.docs.length > 0 && (
							<Text
								fontSize='xs'
								color='fg.muted'
								mt={1}>
								{open.docs.length} unpaid {customer ? 'sales' : 'purchases'}
							</Text>
						)}
						<Flex
							gap={2}
							mt={3}
							wrap='wrap'>
							<Button
								size='sm'
								onClick={() => router.push(customer ? `/customerpayments/new?customer=${id}` : `/supplierpayments/new?supplier=${id}`)}>
								{customer ? 'Receive Payment' : 'Give Payment'}
							</Button>
							<Button
								size='sm'
								variant='outline'
								onClick={() => router.push(customer ? '/sales/new' : '/purchases/new')}>
								{customer ? 'Make Sale' : 'Make Purchase'}
							</Button>
						</Flex>
					</Box>
				</Grid>

				<Flex
					gap={2}
					wrap='wrap'>
					{TABS.map(t => (
						<Button
							key={t}
							size='sm'
							variant={tab === t ? 'solid' : 'outline'}
							onClick={() => setTab(t)}>
							{t === 'Documents' ? (customer ? 'Sales' : 'Purchases') : t}
							{counts[t] !== undefined ? ` (${counts[t]})` : ''}
						</Button>
					))}
				</Flex>

				{tab === 'Ledger' && (
					<Box2>
						<Table.Root
							size='sm'
							minW='560px'>
							<Table.Header>
								<Table.Row>
									{th('Date')}
									{th('Voucher No')}
									{th('Particulars')}
									{th('Debit', true)}
									{th('Credit', true)}
									{th('Balance', true)}
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{((ledger?.rows || []) as any[]).map((r, i) => (
									<Table.Row key={i}>
										{td(dmy(r.date))}
										{td(r.code || '')}
										{td(r.particulars)}
										{td(r.debit ? money(r.debit) : '', true)}
										{td(r.credit ? money(r.credit) : '', true)}
										{td(r.balance === undefined ? '' : money(r.balance), true)}
									</Table.Row>
								))}
								{!ledger?.rows?.length && (
									<Table.Row>
										<Table.Cell
											colSpan={6}
											textAlign='center'
											color='fg.muted'
											py={6}>
											{ledger ? 'No entries.' : 'Loading…'}
										</Table.Cell>
									</Table.Row>
								)}
							</Table.Body>
						</Table.Root>
					</Box2>
				)}

				{tab === 'Documents' && (
					<Box2>
						<Table.Root
							size='sm'
							minW='520px'>
							<Table.Header>
								<Table.Row>
									{th('Date')}
									{th('Slip No')}
									{th('Total', true)}
									{th('Paid', true)}
									{th('Due', true)}
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{((docs?.doc || []) as any[]).map(d => (
									<Table.Row
										key={d._id}
										cursor='pointer'
										_hover={{ bg: 'bg.muted' }}
										onClick={() => router.push(`/${docRoute}/edit/${d._id}`)}>
										{td(dmy(d.orderDate || d.createdAt))}
										{td(d.invoice)}
										{td(money(d.total), true)}
										{td(money(d.paidAmount), true)}
										{td(money(d.dueAmount), true)}
									</Table.Row>
								))}
								{!docs?.doc?.length && (
									<Table.Row>
										<Table.Cell
											colSpan={5}
											textAlign='center'
											color='fg.muted'
											py={6}>
											{docs ? 'None yet.' : 'Loading…'}
										</Table.Cell>
									</Table.Row>
								)}
							</Table.Body>
						</Table.Root>
					</Box2>
				)}

				{tab === 'Payments' && (
					<Box2>
						<Table.Root
							size='sm'
							minW='520px'>
							<Table.Header>
								<Table.Row>
									{th('Date')}
									{th('Slip No')}
									{th('Account')}
									{th('Method')}
									{th(customer ? 'Received' : 'Paid', true)}
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{((pays?.doc || []) as any[]).map(p => (
									<Table.Row key={p._id}>
										{td(dmy(p.date || p.createdAt))}
										{td(p.invoice || p.code || '')}
										{td(p.account?.name || '')}
										{td(p.method || '')}
										{td(money(customer ? p.receivedAmount : p.paidAmount), true)}
									</Table.Row>
								))}
								{!pays?.doc?.length && (
									<Table.Row>
										<Table.Cell
											colSpan={5}
											textAlign='center'
											color='fg.muted'
											py={6}>
											{pays ? 'No payments.' : 'Loading…'}
										</Table.Cell>
									</Table.Row>
								)}
							</Table.Body>
						</Table.Root>
					</Box2>
				)}

				{tab === 'Products' && (
					<Box2>
						<Table.Root
							size='sm'
							minW='480px'>
							<Table.Header>
								<Table.Row>
									{th('Product')}
									{th('Last bought')}
									{th('Qty', true)}
									{th('Amount', true)}
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{bought.map((b, i) => (
									<Table.Row key={i}>
										{td(b.name)}
										{td(dmy(b.last))}
										{td(b.qty, true)}
										{td(money(b.amount), true)}
									</Table.Row>
								))}
								{!bought.length && (
									<Table.Row>
										<Table.Cell
											colSpan={4}
											textAlign='center'
											color='fg.muted'
											py={6}>
											{docs ? 'Nothing bought yet.' : 'Loading…'}
										</Table.Cell>
									</Table.Row>
								)}
							</Table.Body>
						</Table.Root>
					</Box2>
				)}
			</Flex>
		</Layout>
	);
};

export default TraderPage;
