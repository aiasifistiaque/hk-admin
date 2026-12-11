'use client';

import { FC, ReactNode, useState } from 'react';
import NextLink from 'next/link';
import { Box, Button, Flex, Grid, SegmentGroup, Skeleton, Text } from '@chakra-ui/react';
import { Chart, useChart } from '@chakra-ui/charts';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Banknote, HandCoins, Landmark, Receipt, Settings2, Truck, Wallet } from 'lucide-react';

import { Panel, ErrorState } from '../cl';
import { BarList, ColumnChart, DonutChart, PALETTE_CSS } from '../dashboard/charts';
import { bucketLabel, formatCompact } from '../dashboard/types';
import { useGetAllQuery } from '../store';
import { ACC_CARD_LABELS, ACC_CHART_LABELS, AccCard, AccChart, AccPeriod, useGetAccountingDashboardQuery } from '../store/services/accountingApi';

/**
 * Mint Accounting's dashboard (backend docs/accounting AC-06; inventory § Dashboard): DiziCashier's six cards —
 * Today's Sale (paid / credit), Today's Expense, Receivable, Payable, Cash, Bank — and five charts — Top 5 Customers,
 * Top 5 Sale Items, Asset Analysis, Sale Analysis (this week / month / year) and Profit Loss by month. The figures come
 * from the books' own records (accounting/dashboard.ts), so they equal the reports'. Which cards and charts show is each
 * login's choice on Dashboard Settings (/dashboard-settings).
 */

const money = (currency: string) => (n: number) => `${currency} ${(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const CARD_META: Record<AccCard, { icon: any; href: string }> = {
	todays_sale: { icon: Receipt, href: '/sales' },
	todays_expense: { icon: Wallet, href: '/expenses' },
	receivable: { icon: HandCoins, href: '/customers' },
	payable: { icon: Truck, href: '/suppliers' },
	cash: { icon: Banknote, href: '/accounts' },
	bank: { icon: Landmark, href: '/accounts' },
};

const PERIODS: { value: AccPeriod; label: string }[] = [
	{ value: 'week', label: 'This week' },
	{ value: 'month', label: 'This month' },
	{ value: 'year', label: 'This year' },
];

const Card: FC<{ k: AccCard; value: number; sub?: ReactNode; fmt: (n: number) => string }> = ({ k, value, sub, fmt }) => {
	const { icon: I, href } = CARD_META[k];
	return (
		<Box
			asChild
			borderWidth='1px'
			borderColor='border'
			borderRadius='lg'
			bg='bg.panel'
			px={4}
			py={3.5}
			transition='border-color .15s ease'
			_hover={{ borderColor: 'border.emphasized' }}>
			<NextLink href={href}>
				<Flex
					align='center'
					gap={2}
					color='fg.muted'
					fontSize='xs'>
					<I
						size={14}
						strokeWidth={1.75}
					/>
					<Text>{ACC_CARD_LABELS[k]}</Text>
				</Flex>
				<Text
					mt={1.5}
					fontSize='xl'
					fontWeight='600'
					lineHeight='1.2'
					fontVariantNumeric='tabular-nums'>
					{fmt(value)}
				</Text>
				<Text
					mt={1}
					fontSize='xs'
					color='fg.muted'
					minH='18px'>
					{sub}
				</Text>
			</NextLink>
		</Box>
	);
};

const SeeOthers: FC<{ href: string }> = ({ href }) => (
	<Button
		asChild
		size='xs'
		variant='ghost'>
		<NextLink href={href}>
			See Others <ArrowRight size={12} />
		</NextLink>
	</Button>
);

const Nothing: FC<{ children: ReactNode }> = ({ children }) => (
	<Flex
		h='160px'
		align='center'
		justify='center'
		fontSize='sm'
		color='fg.muted'
		textAlign='center'>
		{children}
	</Flex>
);

/** Income and expense side by side for each of the last twelve months. */
const ProfitLossChart: FC<{ rows: { label: string; income: number; expense: number; profit: number }[]; fmt: (n: number) => string }> = ({ rows, fmt }) => {
	const chart = useChart({
		data: rows,
		series: [
			{ name: 'income', color: 'var(--series-1)', label: 'Income' },
			{ name: 'expense', color: 'var(--series-5)', label: 'Expense' },
		],
	});
	return (
		<Box css={PALETTE_CSS}>
			<Chart.Root
				chart={chart}
				w='full'
				h='260px'
				aspectRatio='auto'
				aria-label='Profit Loss'>
				<BarChart
					// Sizes itself to Chart.Root with plain CSS (Recharts 3), as the dashboard's other charts do.
					responsive
					style={{ width: '100%', height: '100%' }}
					margin={{ top: 8, right: 4, left: -4, bottom: 0 }}
					data={chart.data}
					barGap={2}>
					<CartesianGrid
						stroke='var(--chakra-colors-border-muted)'
						strokeDasharray='3 3'
						vertical={false}
					/>
					<XAxis
						dataKey='label'
						axisLine={false}
						tickLine={false}
						tickMargin={8}
						tick={{ fontSize: 11, fill: 'var(--chakra-colors-fg-muted)' }}
						tickFormatter={(k: string) => bucketLabel(k, 'month')}
					/>
					<YAxis
						axisLine={false}
						tickLine={false}
						width={44}
						tick={{ fontSize: 11, fill: 'var(--chakra-colors-fg-muted)' }}
						tickFormatter={(v: number) => formatCompact(v)}
					/>
					<Tooltip
						cursor={{ fill: 'var(--chakra-colors-bg-muted)' }}
						animationDuration={100}
						labelFormatter={(k: any) => bucketLabel(String(k), 'month', true)}
						formatter={(v: any) => fmt(Number(v))}
						content={<Chart.Tooltip />}
					/>
					<Legend content={<Chart.Legend />} />
					{chart.series.map(s => (
						<Bar
							key={s.name}
							dataKey={chart.key(s.name)}
							name={s.label as string}
							fill={chart.color(s.color)}
							maxBarSize={18}
							radius={[4, 4, 0, 0]}
							isAnimationActive
							animationDuration={500}
						/>
					))}
				</BarChart>
			</Chart.Root>
		</Box>
	);
};

const AccountingDashboard: FC = () => {
	const [period, setPeriod] = useState<AccPeriod | undefined>();
	const { data, isLoading, isFetching, error, refetch } = useGetAccountingDashboardQuery({ period }, { refetchOnMountOrArgChange: true });
	const orderCounts: any = useGetAllQuery({ path: 'accounting/orders/counts' } as any).data || {};
	const fmt = money(data?.currency || '৳');
	const shown = (c: AccChart) => !!data?.charts?.[c];
	const settings = (
		<Button
			asChild
			size='xs'
			variant='outline'>
			<NextLink href='/dashboard-settings'>
				<Settings2 size={13} /> Dashboard Settings
			</NextLink>
		</Button>
	);

	if (error)
		return (
			<ErrorState
				error={error}
				message='The dashboard couldn’t load. Try again in a moment.'
				onRetry={refetch}
			/>
		);
	if (isLoading || !data)
		return (
			<Grid
				pt={3}
				gridTemplateColumns='repeat(auto-fill, minmax(180px, 1fr))'
				gap={3}>
				{[0, 1, 2, 3, 4, 5].map(i => (
					<Skeleton
						key={i}
						h='104px'
						borderRadius='lg'
					/>
				))}
			</Grid>
		);

	const c = data.cards;
	const ch = data.charts;
	const cards = (Object.keys(ACC_CARD_LABELS) as AccCard[]).filter(k => c[k]);
	const sub = (k: AccCard): ReactNode => {
		if (k === 'todays_sale' && c.todays_sale) return `Paid ${fmt(c.todays_sale.paid)} · Credit ${fmt(c.todays_sale.credit)}`;
		if (k === 'todays_expense' && c.todays_expense) return `${c.todays_expense.count} expense${c.todays_expense.count === 1 ? '' : 's'}`;
		if (k === 'receivable') return 'Customers owe you';
		if (k === 'payable') return 'You owe suppliers';
		if (k === 'bank') return 'Bank and mobile banking';
		return 'Cash in hand';
	};
	const periodNow = data.period;
	const nothingChosen = !cards.length && !Object.keys(ch).length;

	return (
		<Flex
			direction='column'
			gap={4}
			pt={2}
			pb={8}>
			<Flex justify='flex-end'>{settings}</Flex>
			{nothingChosen && <Nothing>Nothing is chosen to show. Pick cards and charts on Dashboard Settings.</Nothing>}
			<Grid gridTemplateColumns={{ base: '1fr 1fr', md: 'repeat(3, 1fr)' }} gap={3}>
				{[
					['Online orders (all)', orderCounts.all],
					['Pending online orders', orderCounts.pending],
					['Online orders to ship', (orderCounts.confirmed || 0) + (orderCounts.processing || 0) + (orderCounts['ready-to-ship'] || 0)],
				].map(([label, v]) => (
					<Box asChild key={String(label)} borderWidth='1px' borderColor='border' borderRadius='lg' bg='bg.panel' px={4} py={3.5}>
						<NextLink href='/online-orders'>
							<Text color='fg.muted' fontSize='xs'>{label}</Text>
							<Text mt={1.5} fontSize='xl' fontWeight='600' fontVariantNumeric='tabular-nums'>{v ?? 0}</Text>
						</NextLink>
					</Box>
				))}
			</Grid>
			{cards.length > 0 && (
				<Grid
					gridTemplateColumns={{ base: '1fr 1fr', md: 'repeat(3, 1fr)', '2xl': 'repeat(6, 1fr)' }}
					gap={3}>
					{cards.map(k => (
						<Card
							key={k}
							k={k}
							value={(c as any)[k]?.total || 0}
							sub={sub(k)}
							fmt={fmt}
						/>
					))}
				</Grid>
			)}
			{(shown('top_customers') || shown('top_items')) && (
				<Grid
					gridTemplateColumns={{ base: '1fr', lg: shown('top_customers') && shown('top_items') ? '1fr 1fr' : '1fr' }}
					gap={3}>
					{shown('top_customers') && (
						<Panel
							title={ACC_CHART_LABELS.top_customers}
							subtitle='By sales, last 30 days'
							actions={<SeeOthers href='/reports/top-customers' />}>
							{ch.top_customers!.length ? (
								<BarList
									title={ACC_CHART_LABELS.top_customers}
									format={fmt}
									slices={ch.top_customers!.map(x => ({ key: x.id, label: x.label, value: x.value }))}
								/>
							) : (
								<Nothing>No sales to customers in the last 30 days.</Nothing>
							)}
						</Panel>
					)}
					{shown('top_items') && (
						<Panel
							title={ACC_CHART_LABELS.top_items}
							subtitle='By quantity sold, last 30 days'
							actions={<SeeOthers href='/reports/top-sold-products' />}>
							{ch.top_items!.length ? (
								<BarList
									title={ACC_CHART_LABELS.top_items}
									format={n => `${n.toLocaleString()} sold`}
									slices={ch.top_items!.map(x => ({ key: x.id, label: x.label, value: x.value }))}
								/>
							) : (
								<Nothing>No items sold in the last 30 days.</Nothing>
							)}
						</Panel>
					)}
				</Grid>
			)}
			{(shown('asset_analysis') || shown('sale_analysis')) && (
				<Grid
					gridTemplateColumns={{ base: '1fr', lg: shown('asset_analysis') && shown('sale_analysis') ? '2fr 3fr' : '1fr' }}
					gap={3}>
					{shown('asset_analysis') && (
						<Panel
							title={ACC_CHART_LABELS.asset_analysis}
							subtitle='What the business holds, by kind'>
							{ch.asset_analysis!.some(x => x.value > 0) ? (
								<DonutChart
									title={ACC_CHART_LABELS.asset_analysis}
									format={fmt}
									centerFormat={n => `${data.currency} ${formatCompact(n)}`}
									slices={ch.asset_analysis!.filter(x => x.value > 0).map(x => ({ key: x.label, label: x.label, value: x.value }))}
								/>
							) : (
								<Nothing>No assets yet.</Nothing>
							)}
						</Panel>
					)}
					{shown('sale_analysis') && (
						<Panel
							title={ACC_CHART_LABELS.sale_analysis}
							subtitle={periodNow === 'year' ? 'Sales by month' : 'Sales by day'}
							actions={
								<SegmentGroup.Root
									size='xs'
									value={periodNow}
									disabled={isFetching}
									onValueChange={e => e.value && setPeriod(e.value as AccPeriod)}>
									<SegmentGroup.Indicator />
									<SegmentGroup.Items items={PERIODS} />
								</SegmentGroup.Root>
							}>
							<Box css={PALETTE_CSS}>
								<ColumnChart
									title='Sales'
									height={220}
									interval={periodNow === 'year' ? 'month' : 'day'}
									format={fmt}
									points={ch.sale_analysis!.map(x => ({ key: x.label, value: x.value }))}
								/>
							</Box>
						</Panel>
					)}
				</Grid>
			)}
			{shown('profit_loss') && (
				<Panel
					title={ACC_CHART_LABELS.profit_loss}
					subtitle={`Last 12 months · this month’s profit ${fmt(ch.profit_loss!.at(-1)?.profit || 0)}`}>
					<ProfitLossChart
						rows={ch.profit_loss!}
						fmt={fmt}
					/>
				</Panel>
			)}
		</Flex>
	);
};

export default AccountingDashboard;
