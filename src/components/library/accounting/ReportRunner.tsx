'use client';

import { FC, Fragment, useEffect, useMemo, useState } from 'react';
import NextLink from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Box, Button, Checkbox, Flex, Input, Link, Skeleton, Table, Text } from '@chakra-ui/react';
import { Dropdown, ErrorState } from '@/components/library/cl';
import { useGetAllQuery } from '@/components/library/store';
import {
	AccReport,
	AccReportColumn,
	AccReportFilter,
	useGetAccountingReportListQuery,
	useGetAccountingReportRunQuery,
} from '@/components/library/store/services/accountingApi';

/**
 * One Mint Accounting report's filters, Generate / Print / Excel / Cancel and its paper (backend docs/accounting AC-16;
 * DiziCashier's /report/<name>). The filters row: Date Range (this month, last month, this year, last year, custom
 * dates), a customer / supplier / item / account picker, the on/off checks at the right. Generate puts the filters in
 * the address (so a copied link opens the same report; `keep` names address keys of the page around it that stay) and
 * draws the result as DiziCashier's paper. Print prints only the paper. Used by the Reports page (inline, after a
 * category and a report are picked) and by /reports/<key>.
 */

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dmy = (s?: string | null) => (s ? s.split('-').reverse().join('-') : '');
const today = () => ymd(new Date());

type RangeKey = '' | 'this' | 'last' | 'year' | 'lastYear' | 'custom';
const RANGES = (() => {
	const now = new Date();
	const month = (back: number) => {
		const start = new Date(now.getFullYear(), now.getMonth() - back, 1);
		const end = new Date(now.getFullYear(), now.getMonth() - back + 1, 0);
		return { from: ymd(start), to: ymd(end), label: `Month of ${start.toLocaleString(undefined, { month: 'long' })}` };
	};
	const year = (y: number) => ({ from: `${y}-01-01`, to: `${y}-12-31`, label: `Year of ${y}` });
	return { this: month(0), last: month(1), year: year(now.getFullYear()), lastYear: year(now.getFullYear() - 1) } as Record<string, { from: string; to: string; label: string }>;
})();
const rangeOf = (from: string, to: string): RangeKey => {
	if (!from && !to) return '';
	const hit = Object.entries(RANGES).find(([, r]) => r.from === from && r.to === to);
	return (hit?.[0] as RangeKey) || 'custom';
};

const money = (n: any) => (n === null || n === undefined || n === '' ? '' : (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const qty = (n: any) => (n === null || n === undefined || n === '' ? '' : (Number(n) || 0).toLocaleString(undefined, { maximumFractionDigits: 3 }));
const dateCell = (d: any) => {
	if (!d) return '';
	const x = new Date(d);
	return `${pad(x.getDate())}-${pad(x.getMonth() + 1)}-${x.getFullYear()}`;
};
const cell = (c: AccReportColumn, v: any) =>
	c.kind === 'money' ? money(v) : c.kind === 'qty' ? qty(v) : c.kind === 'percent' ? (v === null || v === undefined || v === '' ? '' : `${qty(v)}%`) : c.kind === 'date' ? dateCell(v) : (v ?? '');
const label = (c: AccReportColumn, currency: string) => (c.kind === 'money' ? `${c.label}(${currency})` : c.label);
const right = (c: AccReportColumn) => c.kind === 'money' || c.kind === 'qty' || c.kind === 'percent';

/** Where each picker's records come from. */
const SOURCE: Record<string, string> = { trader: 'customers', product: 'items', category: 'categories', account: 'accounts', warehouse: 'warehouses' };

const Picker: FC<{ f: AccReportFilter; value: string; onChange: (v: string) => void }> = ({ f, value, onChange }) => {
	// HK keeps customers and suppliers in their own collections (Mint's one `traders` table has a kind).
	const path = f.kind === 'choice' ? f.of : f.kind === 'trader' ? (f.of === 'supplier' ? 'suppliers' : 'customers') : SOURCE[f.kind];
	const filters = f.kind === 'trader' ? {} : f.where || {};
	const { data } = useGetAllQuery({ path, limit: 1000, sort: 'name', filters }, { skip: !path });
	const items = useMemo(
		() => [{ value: '', label: f.required ? `Choose ${f.label}` : `All ${f.label}` }, ...(f.options || (data?.doc || []).map((d: any) => ({ value: d._id, label: d.name || d.title || d.code || d._id, details: path === 'customers' ? [d.code, d.phone] : undefined })))],
		[data, f]
	);
	return (
		<Dropdown
			size='sm'
			searchable={!f.options}
			value={value}
			onChange={onChange}
			items={items}
			placeholder={f.label}
		/>
	);
};

/** The report as rows of text, for the Excel (CSV) download. */
const csvOf = (r: AccReport) => {
	const esc = (v: any) => {
		const s = String(v ?? '');
		return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	const lines = [[r.company.name], [r.title], [r.from ? `From: ${dmy(r.from)} to ${dmy(r.to)}` : r.on ? `As on: ${dmy(r.on)}` : ''], []];
	lines.push(r.columns.map(c => (c.group ? `${c.group} – ${label(c, r.currency)}` : label(c, r.currency))));
	for (const row of r.rows) lines.push(r.columns.map((c, i) => (i === 0 && !row[c.key] && row.particulars && !r.columns.some(x => x.key === 'particulars') ? row.particulars : cell(c, row[c.key]))));
	if (r.totals) lines.push(r.columns.map((c, i) => (i === 0 ? `Total(${r.currency})` : r.totals && r.totals[c.key] !== undefined ? cell(c, r.totals[c.key]) : '')));
	return lines.map(l => l.map(esc).join(',')).join('\n');
};

const Paper: FC<{ report: AccReport }> = ({ report }) => {
	const { columns, currency } = report;
	const grouped = columns.some(c => c.group);
	// Header cells for the top line: a column without a group spans both lines; a run of one group is one cell.
	const top: { label: string; span: number; group: boolean }[] = [];
	for (const c of columns) {
		const last = top[top.length - 1];
		if (c.group && last?.group && last.label === c.group) last.span += 1;
		else top.push({ label: c.group || label(c, currency), span: 1, group: !!c.group });
	}
	const totalSpan = (() => {
		const firstNumber = columns.findIndex(c => right(c) && report.totals && report.totals[c.key] !== undefined);
		return firstNumber > 0 ? firstNumber : 1;
	})();
	const period = report.from ? `From: ${dmy(report.from)} to ${dmy(report.to)}` : report.on ? `As on: ${dmy(report.on)}` : '';

	return (
		<Box
			id='acc-report'
			bg='#ffffff'
			color='#18181b'
			borderWidth='1px'
			borderColor='border.muted'
			borderRadius='md'
			px={{ base: 4, md: 10 }}
			py={8}
			// Paper, whatever the panel's theme: literal colours on purpose (the theme's gray scale is collapsed).
			css={{ '& td, & th': { borderColor: '#d4d4d8', color: '#18181b', background: '#ffffff' }, '& th': { background: '#f4f4f5', textTransform: 'none', letterSpacing: 'normal', fontFamily: 'inherit' }, '& tr[data-total] td': { background: '#f4f4f5' }, '& tr[data-heading] td': { background: '#fafafa' }, '& tr[data-sub] td': { color: '#52525b' }, '& a': { color: '#0f766e' } }}>
			<Text
				textAlign='center'
				fontSize='lg'
				fontWeight='600'
				color='#18181b'>
				{report.company.name}
			</Text>
			{report.company.address && (
				<Text
					textAlign='center'
					fontSize='xs'
					color='#52525b'>
					{report.company.address}
				</Text>
			)}
			<Text
				textAlign='center'
				fontWeight='700'
				color='#18181b'
				mt={2}>
				{report.title}
			</Text>
			{report.subtitle && (
				<Text
					textAlign='center'
					fontSize='sm'
					color='#18181b'>
					{report.subtitle}
				</Text>
			)}
			{period && (
				<Text
					textAlign='center'
					fontSize='sm'
					color='#3f3f46'
					mb={5}>
					{period}
				</Text>
			)}
			<Box
				overflowX='auto'
				mt={period ? 0 : 5}>
				<Table.Root
					size='sm'
					css={{ borderCollapse: 'collapse', '& td, & th': { borderWidth: '1px', px: 2, py: 1.5, fontSize: '13px' }, '& td': { fontVariantNumeric: 'tabular-nums' } }}>
					<Table.Header>
						<Table.Row>
							{top.map((h, i) => (
								<Table.ColumnHeader
									key={i}
									colSpan={h.span}
									rowSpan={grouped && !h.group ? 2 : 1}
									textAlign={h.group ? 'center' : right(columns[top.slice(0, i).reduce((s, x) => s + x.span, 0)]) ? 'right' : 'left'}
																		fontWeight='600'
									verticalAlign='middle'>
									{h.label}
								</Table.ColumnHeader>
							))}
						</Table.Row>
						{grouped && (
							<Table.Row>
								{columns
									.filter(c => c.group)
									.map(c => (
										<Table.ColumnHeader
											key={c.key}
											textAlign='right'
																						fontWeight='600'>
											{label(c, currency)}
										</Table.ColumnHeader>
									))}
							</Table.Row>
						)}
					</Table.Header>
					<Table.Body>
						{report.rows.map((row, i) => {
							const style = row._style;
							// A line of the report that isn't a record (Opening Balance, a section heading, an item under a slip).
							if (style === 'heading')
								return (
									<Table.Row
										key={i}
										data-heading=''>
										<Table.Cell
											colSpan={columns.length}
											fontWeight='700'>
											{row.particulars}
										</Table.Cell>
									</Table.Row>
								);
							const textCol = columns.findIndex(c => c.key === 'particulars');
							return (
								<Table.Row
									key={i}
									fontWeight={style === 'total' || style === 'subtotal' ? 600 : undefined}
									data-total={style === 'total' ? '' : undefined}
									data-sub={style === 'sub' ? '' : undefined}>
									{columns.map((c, ci) => {
										let v: any = cell(c, row[c.key]);
										if (ci === 0 && textCol === -1 && !row[c.key] && row.particulars) v = row.particulars;
										if (c.kind === 'code' && row._link && v)
											v = (
												<Link asChild>
													<NextLink href={`/${row._link.route}/${row._link.id}`}>{v}</NextLink>
												</Link>
											);
										return (
											<Table.Cell
												key={c.key}
												textAlign={right(c) ? 'right' : 'left'}
												ps={c.key === 'particulars' && (row._indent || style === 'sub') ? 6 : undefined}
												fontStyle={style === 'sub' ? 'italic' : undefined}>
												{v}
											</Table.Cell>
										);
									})}
								</Table.Row>
							);
						})}
						{report.totals && report.rows.length > 0 && (
							<Table.Row
								fontWeight='700'
								data-total=''>
								<Table.Cell
									colSpan={totalSpan}
									textAlign='right'>
									Total({currency})
								</Table.Cell>
								{columns.slice(totalSpan).map(c => (
									<Table.Cell
										key={c.key}
										textAlign={right(c) ? 'right' : 'left'}>
										{report.totals && report.totals[c.key] !== undefined ? cell(c, report.totals[c.key]) : ''}
									</Table.Cell>
								))}
							</Table.Row>
						)}
					</Table.Body>
				</Table.Root>
				{!report.rows.length && (
					<Text
						py={6}
						textAlign='center'
						color='#52525b'
						fontSize='sm'>
						Nothing to show for these filters.
					</Text>
				)}
			</Box>
			{report.notes.map(n => (
				<Text
					key={n}
					mt={3}
					fontSize='xs'
					color='#52525b'>
					{n}
				</Text>
			))}
			<Flex
				justify='space-between'
				mt={6}
				fontSize='xs'
				color='#52525b'>
				<Text color='#52525b'>Print Date: {dmy(today())}</Text>
				<Text color='#52525b'>{report.rows.length >= 5000 ? 'Showing the first 5,000 lines — narrow the dates to see the rest.' : ''}</Text>
			</Flex>
		</Box>
	);
};

export const ReportRunner: FC<{ reportKey: string; keep?: string[]; heading?: boolean; onCancel: () => void }> = ({
	reportKey: key,
	keep = [],
	heading = false,
	onCancel,
}) => {
	const params = useSearchParams();
	const router = useRouter();
	const pathname = usePathname();
	const { data: list, isLoading: listLoading } = useGetAccountingReportListQuery();
	const meta = list?.reports.find(r => r.key === key);

	// The filters being set: the address's until Generate.
	const [draft, setDraft] = useState<Record<string, string>>({});
	const [customOpen, setCustomOpen] = useState(false);
	const [missing, setMissing] = useState<string[]>([]);
	useEffect(() => {
		if (!meta) return;
		const d: Record<string, string> = {};
		for (const f of meta.filters) {
			if (f.kind === 'range') {
				d.from = params.get('from') || '';
				d.to = params.get('to') || '';
			} else if (f.kind === 'date') d.on = params.get('on') || today();
			else if (f.kind === 'month') d.month = params.get('month') || today().slice(0, 7);
			else if (f.kind === 'check') d[f.key] = params.get(f.key) ?? (f.on ? 'true' : 'false');
			else d[f.key] = params.get(f.key) || '';
		}
		setDraft(d);
		setCustomOpen(rangeOf(d.from || '', d.to || '') === 'custom');
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [meta]);

	const run = params.get('run') === '1';
	const runParams = useMemo(() => {
		const p: Record<string, string> = {};
		params.forEach((v, k) => k !== 'run' && !keep.includes(k) && v !== '' && (p[k] = v));
		return p;
	}, [params]);
	const { data, isFetching, isError, error, refetch } = useGetAccountingReportRunQuery({ key, params: runParams }, { skip: !run || !meta, refetchOnMountOrArgChange: true });

	const set = (k: string, v: string) => setDraft(d => ({ ...d, [k]: v }));
	const range: RangeKey = customOpen ? 'custom' : rangeOf(draft.from || '', draft.to || '');
	const pickRange = (v: string) => {
		setCustomOpen(v === 'custom');
		if (RANGES[v]) setDraft(d => ({ ...d, from: RANGES[v].from, to: RANGES[v].to }));
		else if (v === '') setDraft(d => ({ ...d, from: '', to: '' }));
	};

	const generate = () => {
		if (!meta) return;
		const empty = (f: AccReportFilter) => (f.kind === 'range' ? !draft.from || !draft.to : !draft[f.kind === 'date' ? 'on' : f.kind === 'month' ? 'month' : f.key]);
		const gaps = meta.filters.filter(f => f.required && empty(f)).map(f => f.label);
		setMissing(gaps);
		if (gaps.length) return;
		const q = new URLSearchParams();
		for (const k of keep) if (params.get(k)) q.set(k, params.get(k)!);
		for (const [k, v] of Object.entries(draft)) if (v) q.set(k, v);
		q.set('run', '1');
		router.replace(`${pathname}?${q}`, { scroll: false });
		if (run) refetch();
	};

	const excel = () => {
		if (!data) return;
		const blob = new Blob(['﻿' + csvOf(data)], { type: 'text/csv;charset=utf-8' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `${data.title}${data.from ? ` ${data.from} to ${data.to}` : data.on ? ` ${data.on}` : ''}.csv`;
		a.click();
		URL.revokeObjectURL(a.href);
	};

	const filters = meta?.filters || [];
	const checks = filters.filter(f => f.kind === 'check');
	const fields = filters.filter(f => f.kind !== 'check');

	return (
		<>
			{/* Print only the paper. */}
			<style>{`@media print { body * { visibility: hidden !important; } #acc-report, #acc-report * { visibility: visible !important; } #acc-report { position: absolute; left: 0; top: 0; width: 100%; border: 0 !important; padding: 0 !important; } @page { margin: 12mm; } }`}</style>
			<Flex
				direction='column'
				gap={5}>
				{heading && meta && (
					<Text
						as='h2'
						fontSize='lg'
						fontWeight='600'>
						{meta.title}
					</Text>
				)}
				{!listLoading && !meta ? (
					<ErrorState message='There’s no such report.' />
				) : (
					<>
						<Flex
							gap={3}
							flexWrap='wrap'
							align='flex-start'
							justify='space-between'>
							<Flex
								gap={3}
								flexWrap='wrap'
								align='flex-start'>
								{fields.map(f => (
									<Box key={f.key}>
										{f.kind === 'range' ? (
											<Flex
												gap={2}
												align='center'
												flexWrap='wrap'>
												<Box w='190px'>
													<Dropdown
														size='sm'
														value={range}
														onChange={pickRange}
														items={[
															{ value: '', label: '--Choose Date Range--' },
															...['this', 'last', 'year', 'lastYear'].map(k => ({ value: k, label: RANGES[k].label })),
															{ value: 'custom', label: 'Custom Date' },
														]}
													/>
												</Box>
												{range === 'custom' && (
													<>
														<Input
															size='sm'
															type='date'
															w='150px'
															aria-label='From'
															value={draft.from || ''}
															onChange={e => set('from', e.target.value)}
														/>
														<Text
															fontSize='sm'
															color='fg.muted'>
															to
														</Text>
														<Input
															size='sm'
															type='date'
															w='150px'
															aria-label='To'
															value={draft.to || ''}
															onChange={e => set('to', e.target.value)}
														/>
													</>
												)}
											</Flex>
										) : f.kind === 'date' ? (
											<Flex
												align='center'
												gap={2}>
												<Text
													fontSize='sm'
													color='fg.muted'>
													{f.label}
												</Text>
												<Input
													size='sm'
													type='date'
													w='160px'
													aria-label={f.label}
													value={draft.on || ''}
													onChange={e => set('on', e.target.value)}
												/>
											</Flex>
										) : f.kind === 'month' ? (
											<Input
												size='sm'
												type='month'
												w='170px'
												aria-label={f.label}
												value={draft.month || ''}
												onChange={e => set('month', e.target.value)}
											/>
										) : (
											<Box w='240px'>
												<Picker
													f={f}
													value={draft[f.key] || ''}
													onChange={v => set(f.key, v)}
												/>
											</Box>
										)}
										{missing.includes(f.label) && (
											<Text
												fontSize='xs'
												color='fg.error'
												mt={1}>
												{f.label} is required
											</Text>
										)}
									</Box>
								))}
							</Flex>
							{checks.length > 0 && (
								<Flex
									direction='column'
									gap={1.5}>
									{checks.map(f => (
										<Checkbox.Root
											key={f.key}
											size='sm'
											checked={draft[f.key] === 'true'}
											onCheckedChange={e => set(f.key, e.checked ? 'true' : 'false')}>
											<Checkbox.HiddenInput />
											<Checkbox.Control />
											<Checkbox.Label fontSize='sm'>{f.label}</Checkbox.Label>
										</Checkbox.Root>
									))}
								</Flex>
							)}
						</Flex>

						<Flex
							gap={2}
							flexWrap='wrap'>
							<Button
								size='sm'
								onClick={generate}
								loading={isFetching}
								disabled={!meta}>
								Generate
							</Button>
							<Button
								size='sm'
								variant='outline'
								onClick={() => window.print()}
								disabled={!data || !run}>
								Print
							</Button>
							<Button
								size='sm'
								variant='outline'
								onClick={excel}
								disabled={!data || !run}>
								Excel
							</Button>
							<Button
								size='sm'
								variant='outline'
								colorPalette='red'
								onClick={onCancel}>
								Cancel
							</Button>
						</Flex>

						{!run ? null : isError ? (
							<ErrorState
								message={(error as any)?.data?.message || 'Couldn’t load the report'}
								onRetry={refetch}
							/>
						) : !data || (isFetching && data.key !== key) ? (
							<Skeleton
								h='240px'
								borderRadius='md'
							/>
						) : (
							<Box opacity={isFetching ? 0.6 : 1}>
								<Paper report={data} />
							</Box>
						)}
					</>
				)}
			</Flex>
		</>
	);
};
