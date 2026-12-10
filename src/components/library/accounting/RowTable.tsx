'use client';

import { FC } from 'react';
import { Box, Button, Flex, IconButton, Table, Text } from '@chakra-ui/react';
import { MdAdd, MdDeleteOutline } from 'react-icons/md';
import Input from '../utils/inputs/input-components/InputElement';
import VDataMenu from '../utils/inputs/VDataMenu.new';
import Dropdown from '../cl/Dropdown';
import type { RowTableSpec } from './rowTables';

/**
 * A form's line items as DiziCashier lays them out (rowTables.ts): the rows
 * typed in place — the pick, then the numbers and notes — a bin on each row,
 * and the totals beside "+ Add" under them. An empty list still shows one
 * blank row to type into; it is only kept once something is typed.
 */

type Sub = { name: string; label?: string; type?: string; formula?: string; options?: { value: any; label?: string }[] };

type Props = {
	name: string;
	value: any;
	onChange: (e: { target: { name: string; value: any[] } }) => void;
	dataModel: Sub[];
	spec: RowTableSpec;
	addLabel?: string;
	isDisabled?: boolean;
};

const n = (v: any) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const money = (v: number) => v.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** A row's own formula (quantity * price - discount) from its numbers; only arithmetic is read. */
const rowFormula = (formula: string, row: any): number => {
	const expr = formula.replace(/[A-Za-z_]\w*/g, k => String(n(row?.[k])));
	if (!/^[\d\s.+\-*/()]+$/.test(expr)) return 0;
	try {
		const out = Function(`"use strict"; return (${expr});`)();
		return Number.isFinite(out) ? Math.round(out * 100) / 100 : 0;
	} catch {
		return 0;
	}
};

const RowTable: FC<Props> = ({ name, value, onChange, dataModel, spec, addLabel, isDisabled }) => {
	const saved: any[] = Array.isArray(value) ? value : [];
	const rows = saved.length ? saved : [{ ...spec.start }];
	const { pick } = spec;
	const formulas = dataModel.filter(f => f.type === 'formula' && f.formula);
	const columns = dataModel.filter(f => f.name !== pick.key && !spec.hide?.includes(f.name));
	const labelOf = (f: Sub) => spec.labels?.[f.name] || f.label || f.name;
	const isNumber = (f: Sub) => f.type === 'number' || f.type === 'formula';

	/** Every change writes the whole list back, each row's formulas worked out again. */
	const write = (next: any[]) =>
		onChange({
			target: {
				name,
				value: next.map(r => formulas.reduce((row, f) => ({ ...row, [f.name]: rowFormula(f.formula!, row) }), r)),
			},
		});
	const update = (i: number, patch: Record<string, any>) => write(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
	const remove = (i: number) => write(rows.filter((_, j) => j !== i));
	const add = () => write([...rows, { ...spec.start }]);

	const picked = (i: number, doc: any) => {
		const patch: Record<string, any> = { [pick.key]: doc?._id || '', [pick.nameKey]: doc?._id ? doc?.name || '' : '' };
		Object.entries(pick.fill || {}).forEach(([to, from]) => {
			if (doc?.[from] !== undefined && doc?.[from] !== null) patch[to] = doc[from];
		});
		update(i, patch);
	};

	const sums = (spec.sums || []).filter(k => dataModel.some(f => f.name === k));
	const sumOf = (k: string) => rows.reduce((a, r) => a + n(r?.[k]), 0);
	const balanced = sums.length === 2 && sums.includes('debit') ? Math.round(sumOf('debit') * 100) === Math.round(sumOf('credit') * 100) : true;

	const cell = (f: Sub, r: any, i: number) => {
		if (f.name === pick.nameKey)
			return (
				<Box minW='200px'>
					<VDataMenu
						label=''
						name={`${name}.${i}.${pick.key}`}
						model={pick.model}
						value={r?.[pick.key]}
						type='object'
						item={{ optionFilters: pick.filters }}
						formData={{}}
						placeholder={labelOf(f)}
						disabled={isDisabled}
						onChange={(e: any) => picked(i, e?.target?.value)}
					/>
				</Box>
			);
		if (f.type === 'formula')
			return (
				<Text
					textAlign='end'
					fontVariantNumeric='tabular-nums'
					px={2}>
					{money(rowFormula(f.formula || '', r))}
				</Text>
			);
		if (f.type === 'select')
			return (
				<Dropdown
					size='sm'
					value={r?.[f.name] ?? ''}
					placeholder={labelOf(f)}
					items={(f.options || []).map(o => ({ value: String(o.value), label: o.label || String(o.value) }))}
					onChange={v => update(i, { [f.name]: v })}
				/>
			);
		return (
			<Input
				size='sm'
				px={2}
				minW={isNumber(f) ? '90px' : '140px'}
				type={isNumber(f) ? 'number' : 'text'}
				textAlign={isNumber(f) ? 'end' : 'start'}
				placeholder={isNumber(f) ? '0' : labelOf(f)}
				value={r?.[f.name] ?? ''}
				disabled={isDisabled}
				onChange={(e: any) => {
					const v = e.target.value;
					update(i, { [f.name]: isNumber(f) ? (v === '' ? '' : Number(v)) : v });
				}}
			/>
		);
	};

	return (
		<Box
			w='full'
			overflowX='auto'
			borderWidth='1px'
			borderRadius='md'>
			<Table.Root
				size='sm'
				variant='line'
				bg='transparent'
				css={{ '& tbody tr, & tfoot tr': { background: 'transparent' }, '& td': { verticalAlign: 'middle' } }}>
				<Table.Header>
					<Table.Row bg='bg.muted'>
						{columns.map(f => (
							<Table.ColumnHeader
								key={f.name}
								whiteSpace='nowrap'
								textAlign={isNumber(f) ? 'end' : 'start'}>
								{labelOf(f)}
								{f.name === pick.nameKey && (
									<Text
										as='span'
										color='red.500'>
										{' '}
										*
									</Text>
								)}
							</Table.ColumnHeader>
						))}
						<Table.ColumnHeader
							w='1%'
							textAlign='end'>
							Action
						</Table.ColumnHeader>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{rows.map((r, i) => (
						<Table.Row key={i}>
							{columns.map(f => (
								<Table.Cell key={f.name}>{cell(f, r, i)}</Table.Cell>
							))}
							<Table.Cell textAlign='end'>
								<IconButton
									aria-label='Remove row'
									size='xs'
									variant='ghost'
									colorPalette='red'
									disabled={isDisabled || (!saved.length && rows.length === 1)}
									onClick={() => remove(i)}>
									<MdDeleteOutline />
								</IconButton>
							</Table.Cell>
						</Table.Row>
					))}
				</Table.Body>
			</Table.Root>
			<Flex
				align='center'
				justify='flex-end'
				gap={4}
				px={3}
				py={2}
				borderTopWidth='1px'
				flexWrap='wrap'>
				{sums.map(k => (
					<Flex
						key={k}
						align='baseline'
						gap={2}>
						<Text
							fontSize='sm'
							color='fg.muted'>
							{sums.length === 1 ? 'Total' : `Total ${spec.labels?.[k] || k}`}:
						</Text>
						<Text
							fontWeight='600'
							fontVariantNumeric='tabular-nums'
							color={balanced ? undefined : 'red.500'}>
							{money(sumOf(k))}
						</Text>
					</Flex>
				))}
				{!isDisabled && (
					<Button
						size='xs'
						variant='outline'
						onClick={add}>
						<MdAdd /> {addLabel?.replace(/^Add\b/i, 'Add') || 'Add'}
					</Button>
				)}
			</Flex>
		</Box>
	);
};

export default RowTable;
