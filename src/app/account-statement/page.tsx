'use client';

import { FC, Suspense, useMemo, useState } from 'react';
import NextLink from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Box, Button, Flex, Input, Link, Skeleton, Table, Text } from '@chakra-ui/react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton, Layout } from '@/components/library';
import { styles } from '@/components/library/config';
import { toaster } from '@/components/ui/toaster';
import { downloadExport, type ExportFormat } from '@/components/library/accounting/exportFile';
import { Dropdown, ErrorState } from '@/components/library/cl';
import { useGetAllQuery } from '@/components/library/store';
import { useGetAccountStatementQuery } from '@/components/library/store/services/accountingApi';

/**
 * Mint Accounting's Account Statement (backend docs/accounting AC-12; DiziCashier's /accounts/statement): a Date Range
 * (this month, last month, custom dates) and an Account picker over one table — Date, Voucher No, Reference, In, Out,
 * Balance — that opens with the Previous Balance and runs the balance down every journal line. DiziCashier's layout,
 * Mint's look: the header bar takes the project theme's accent. The account and dates live in the address, so the
 * Chart of Accounts' statement link (and a copied link) opens it filled in.
 */

type RangeKey = '' | 'this' | 'last' | 'custom';

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthBounds = (back: number) => {
	const now = new Date();
	const start = new Date(now.getFullYear(), now.getMonth() - back, 1);
	const end = new Date(now.getFullYear(), now.getMonth() - back + 1, 0);
	return { from: ymd(start), to: ymd(end), label: `Month of ${start.toLocaleString(undefined, { month: 'long' })}` };
};

const amount = (n: any) => (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (d: any) => (d ? new Date(d).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : '');

/** The document a journal line came from, by the engine's sourceType → its books route (record page /<route>/<id>). */
const SOURCE_ROUTE: Record<string, string> = {
	sale: 'sales',
	sale_return: 'salereturns',
	product_return: 'productreturns',
	exchange: 'saleexchanges',
	purchase: 'purchases',
	purchase_return: 'purchasereturns',
	payment: 'customerpayments',
	customer_payment: 'customerpayments',
	supplier_payment: 'supplierpayments',
	expense: 'expensetransactions',
	income: 'incometransactions',
	transfer: 'transactions',
	stock_adjustment: 'adjustments',
	production: 'productions',
};

const StatementPage: FC = () => {
	const params = useSearchParams();
	const router = useRouter();
	const pathname = usePathname();
	const account = params.get('account') || '';
	const from = params.get('from') || '';
	const to = params.get('to') || '';
	const [customOpen, setCustomOpen] = useState(false);
	const [exportOpen, setExportOpen] = useState(false);
	const [format, setFormat] = useState<ExportFormat>('xlsx');
	const [exporting, setExporting] = useState(false);

	const thisMonth = useMemo(() => monthBounds(0), []);
	const lastMonth = useMemo(() => monthBounds(1), []);
	const range: RangeKey =
		!from && !to && !customOpen
			? ''
			: from === thisMonth.from && to === thisMonth.to && !customOpen
				? 'this'
				: from === lastMonth.from && to === lastMonth.to && !customOpen
					? 'last'
					: 'custom';

	const go = (next: Record<string, string>) => {
		const q = new URLSearchParams(params.toString());
		for (const [k, v] of Object.entries(next)) v ? q.set(k, v) : q.delete(k);
		router.replace(`${pathname}${q.toString() ? `?${q}` : ''}`, { scroll: false });
	};

	const pickRange = (v: string) => {
		setCustomOpen(v === 'custom');
		if (v === 'this') go({ from: thisMonth.from, to: thisMonth.to });
		else if (v === 'last') go({ from: lastMonth.from, to: lastMonth.to });
		else if (v === '') go({ from: '', to: '' });
	};

	const { data: accounts } = useGetAllQuery({ path: 'accounting/accounts', limit: 1000 });
	const accountItems = useMemo(() => (accounts?.doc || []).map((a: any) => ({ value: a._id, label: a.name })), [accounts]);

	const { data, isFetching, isError, error, refetch } = useGetAccountStatementQuery(
		{ account, from: from || undefined, to: to || undefined },
		{ skip: !account, refetchOnMountOrArgChange: true }
	);
	const currency = data?.currency || '৳';

	// The file is written by the backend (accounting/statement/export); the panel only downloads it.
	const runExport = async () => {
		setExporting(true);
		try {
			await downloadExport(
				'accounting/statement/export',
				{ format, account, from, to, tz: String(new Date().getTimezoneOffset()) },
				`account-statement.${format}`
			);
			setExportOpen(false);
		} catch (e: any) {
			toaster.create({ title: 'Export failed', description: e?.message || 'The file could not be made.', type: 'error' });
		} finally {
			setExporting(false);
		}
	};

	return (
		<Layout
			title='Account Statement'
			path='accounts-statement'>
			<Flex
				direction='column'
				gap={5}
				pb={10}>
				<Text
					as='h1'
					fontSize='xl'
					fontWeight='600'
					pb={4}
					borderBottomWidth='1px'
					borderColor='border.muted'>
					Account Statement
				</Text>

				<Flex
					gap={3}
					flexWrap='wrap'
					align='center'>
					<Box w='200px'>
						<Dropdown
							size='sm'
							value={range}
							onChange={pickRange}
							items={[
								{ value: '', label: 'All dates' },
								{ value: 'this', label: thisMonth.label },
								{ value: 'last', label: lastMonth.label },
								{ value: 'custom', label: 'Custom Date' },
							]}
						/>
					</Box>
					{range === 'custom' && (
						<Flex
							gap={2}
							align='center'>
							<Input
								size='sm'
								type='date'
								w='160px'
								aria-label='From'
								value={from}
								onChange={e => go({ from: e.target.value })}
							/>
							<Text
								fontSize='sm'
								color='fg.muted'>
								to
							</Text>
							<Input
								size='sm'
								type='date'
								w='160px'
								aria-label='To'
								value={to}
								onChange={e => go({ to: e.target.value })}
							/>
						</Flex>
					)}
					<Box w='280px'>
						<Dropdown
							size='sm'
							searchable
							value={account}
							onChange={v => go({ account: v })}
							items={accountItems}
							placeholder='Account'
						/>
					</Box>
					<Button
						size='sm'
						variant='outline'
						ml='auto'
						disabled={!account}
						onClick={() => setExportOpen(true)}>
						<Download size={15} />
						Export
					</Button>
				</Flex>

				{isError ? (
					<ErrorState
						message={(error as any)?.data?.message || 'Couldn’t load the statement'}
						onRetry={refetch}
					/>
				) : (
					<Box overflowX='auto'>
						<Table.Root
							size='sm'
							interactive>
							<Table.Header>
								<Table.Row
									bg='accent.solid'
									css={{ '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', py: 2, h: '36px', borderBottomWidth: 0 } }}>
									<Table.ColumnHeader w='130px'>Date</Table.ColumnHeader>
									<Table.ColumnHeader w='140px'>Voucher No</Table.ColumnHeader>
									<Table.ColumnHeader>Reference</Table.ColumnHeader>
									<Table.ColumnHeader textAlign='right'>In({currency})</Table.ColumnHeader>
									<Table.ColumnHeader textAlign='right'>Out({currency})</Table.ColumnHeader>
									<Table.ColumnHeader textAlign='right'>Balance({currency})</Table.ColumnHeader>
								</Table.Row>
							</Table.Header>
							<Table.Body css={{ '& td': { fontVariantNumeric: 'tabular-nums' } }}>
								<Table.Row>
									<Table.Cell
										colSpan={5}
										textAlign='right'
										color='fg.muted'>
										Previous Balance :
									</Table.Cell>
									<Table.Cell
										textAlign='right'
										fontWeight='600'>
										{account && data ? amount(data.previous) : ''}
									</Table.Cell>
								</Table.Row>
								{account && isFetching && !data
									? [0, 1, 2].map(i => (
											<Table.Row key={i}>
												<Table.Cell colSpan={6}>
													<Skeleton h='20px' />
												</Table.Cell>
											</Table.Row>
										))
									: (data?.rows || []).map(r => {
											const route = SOURCE_ROUTE[r.sourceType];
											return (
												<Table.Row
													key={r._id}
													css={{ '&:nth-of-type(even)': { bg: 'bg.subtle' } }}>
													<Table.Cell>{day(r.date)}</Table.Cell>
													<Table.Cell>
														{route && r.sourceId && r.voucherNo ? (
															<Link
																asChild
																color='accent.fg'>
																<NextLink href={`/${route}/${r.sourceId}`}>{r.voucherNo}</NextLink>
															</Link>
														) : (
															r.voucherNo
														)}
													</Table.Cell>
													<Table.Cell>{r.reference}</Table.Cell>
													<Table.Cell textAlign='right'>{r.in ? amount(r.in) : ''}</Table.Cell>
													<Table.Cell textAlign='right'>{r.out ? amount(r.out) : ''}</Table.Cell>
													<Table.Cell textAlign='right'>{amount(r.balance)}</Table.Cell>
												</Table.Row>
											);
										})}
								{data && data.rows.length > 0 && (
									<Table.Row fontWeight='600'>
										<Table.Cell
											colSpan={3}
											textAlign='right'>
											Total
										</Table.Cell>
										<Table.Cell textAlign='right'>{amount(data.totalIn)}</Table.Cell>
										<Table.Cell textAlign='right'>{amount(data.totalOut)}</Table.Cell>
										<Table.Cell textAlign='right'>{amount(data.closing)}</Table.Cell>
									</Table.Row>
								)}
							</Table.Body>
						</Table.Root>
						{!account ? (
							<Text
								py={8}
								textAlign='center'
								color='fg.muted'
								fontSize='sm'>
								Pick an account to see its statement.
							</Text>
						) : data && !data.rows.length ? (
							<Text
								py={8}
								textAlign='center'
								color='fg.muted'
								fontSize='sm'>
								No transactions in these dates.
							</Text>
						) : data?.more ? (
							<Text
								pt={3}
								color='fg.muted'
								fontSize='sm'>
								Showing the first 5,000 lines — narrow the dates to see the rest.
							</Text>
						) : null}
					</Box>
				)}
			</Flex>

			<Dialog
				isOpen={exportOpen}
				onClose={() => !exporting && setExportOpen(false)}
				forceModal>
				<DialogHeader
					divider
					icon={<Download size={17} strokeWidth={1.75} />}
					description='Choose a file type'>
					Export Account Statement
				</DialogHeader>
				<DialogCloseButton />
				<DialogBody>
					<Flex gap={3}>
						{(
							[
								{ value: 'xlsx', label: 'Excel', hint: '.xlsx spreadsheet', icon: <FileSpreadsheet size={20} strokeWidth={1.5} /> },
								{ value: 'pdf', label: 'PDF', hint: 'A4 document', icon: <FileText size={20} strokeWidth={1.5} /> },
							] as const
						).map(o => (
							<Flex
								key={o.value}
								as='button'
								flex='1'
								direction='column'
								align='center'
								gap={1}
								py={4}
								rounded='md'
								borderWidth='1px'
								borderColor={format === o.value ? 'accent.solid' : 'border.muted'}
								bg={format === o.value ? 'bg.subtle' : 'transparent'}
								cursor='pointer'
								aria-pressed={format === o.value}
								onClick={() => setFormat(o.value)}>
								{o.icon}
								<Text fontWeight='600'>{o.label}</Text>
								<Text
									fontSize='xs'
									color='fg.muted'>
									{o.hint}
								</Text>
							</Flex>
						))}
					</Flex>
				</DialogBody>
				<DialogFooter>
					<DiscardButton
						onClick={() => setExportOpen(false)}
						disabled={exporting}>
						Cancel
					</DiscardButton>
					<Button
						{...(styles.MODAL_BUTTON as any)}
						loading={exporting}
						onClick={runExport}>
						Export
					</Button>
				</DialogFooter>
			</Dialog>
		</Layout>
	);
};

const AccountStatementPage: FC = () => (
	<Suspense>
		<StatementPage />
	</Suspense>
);

export default AccountStatementPage;
