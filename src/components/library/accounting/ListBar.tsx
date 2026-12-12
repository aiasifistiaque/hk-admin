'use client';

import { FC, useEffect, useState } from 'react';
import { Button, Flex, Group, Input, Text } from '@chakra-ui/react';
import { Search, X } from 'lucide-react';

import { useAppDispatch, useAppSelector } from '../hooks/useReduxHooks';
import { applyFilters, updateSearch, updateTable } from '../store/slices/tableSlice';
import { useGetAllQuery } from '../store';
import { Dropdown } from '../cl';
import { ListBox, ListSpec } from './listSpecs';

/**
 * DiziCashier's row above a list (AC-12): the quick status buttons (All / Paid / Unpaid…) and the
 * filter boxes (customer, slip no, date range…), in Mint's look. Every box writes the same table
 * state the filter chips and search do, so they stay in step with them and with the address.
 */
const ListBar: FC<{ spec: ListSpec }> = ({ spec }) => {
	const filters = useAppSelector((s: any) => s.table?.filters || {});
	const dispatch = useAppDispatch();
	const set = (key: string, value: string) => {
		dispatch(applyFilters({ key, value }));
		dispatch(updateTable({ page: 1 }));
	};

	const isOn = (quick: Record<string, string>) => Object.entries(quick).every(([k, v]) => String(filters[k] ?? '') === v);
	const quick = spec.quick || [];
	const boxes = spec.boxes || [];
	if (!quick.length && !boxes.length) return null;

	return (
		<Flex
			direction='column'
			gap={3}>
			{quick.length > 0 && (
				<Flex
					gap={2}
					wrap='wrap'>
					{quick.map(q => {
						const on = isOn(q.filters);
						const tone = q.tone || 'gray';
						return (
							<Button
								key={q.label}
								size='sm'
								h='32px'
								px={4}
								variant='outline'
								aria-pressed={on}
								borderColor={on ? `${tone}.solid` : 'border'}
								bg={on ? `${tone}.solid` : 'transparent'}
								color={on ? `${tone}.contrast` : tone === 'gray' ? 'fg' : `${tone}.fg`}
								_hover={{ bg: on ? `${tone}.solid` : `${tone}.subtle` }}
								onClick={() => Object.entries(q.filters).forEach(([k, v]) => set(k, v))}>
								{q.label}
							</Button>
						);
					})}
				</Flex>
			)}
			{boxes.length > 0 && (
				<Flex
					gap={3}
					wrap='wrap'
					align='flex-end'>
					{boxes.map((box, i) => (
						<Box
							key={i}
							box={box}
							filters={filters}
							set={set}
						/>
					))}
				</Flex>
			)}
		</Flex>
	);
};

const Label = ({ children }: { children: string }) => (
	<Text
		fontSize='xs'
		fontWeight='500'
		color='fg.muted'
		mb={1}>
		{children}
	</Text>
);

const Box: FC<{ box: ListBox; filters: any; set: (key: string, value: string) => void }> = ({ box, filters, set }) => {
	if (box.kind === 'search') return <SearchBox label={box.label} />;
	if (box.kind === 'ref') return <RefBox box={box} value={filters[box.field] || ''} set={set} />;
	if (box.kind === 'date') return <DateBox field={box.field || 'date'} label={box.label} value={filters[`${box.field || 'date'}_btwn`] || ''} set={set} />;
	return <RangeBox box={box} filters={filters} set={set} />;
};

const SearchBox = ({ label }: { label: string }) => {
	const search = useAppSelector((s: any) => s.table?.search || '');
	const dispatch = useAppDispatch();
	const [value, setValue] = useState(search);
	useEffect(() => setValue(search), [search]);
	const submit = (v: string) => {
		dispatch(updateSearch(v));
		dispatch(updateTable({ page: 1 }));
	};
	return (
		<Flex
			direction='column'
			minW='300px'>
			<Label>{label}</Label>
			<Group attached>
				<Input
					size='sm'
					h='32px'
					value={value}
					placeholder={label}
					onChange={e => setValue(e.target.value)}
					onKeyDown={e => e.key === 'Enter' && submit(value)}
				/>
				<Button
					size='sm'
					h='32px'
					variant='outline'
					aria-label={value && value === search ? 'Clear' : 'Search'}
					onClick={() => (value && value === search ? (setValue(''), submit('')) : submit(value))}>
					{value && value === search ? <X size={14} /> : <Search size={14} />}
				</Button>
			</Group>
		</Flex>
	);
};

const RefBox = ({ box, value, set }: { box: Extract<ListBox, { kind: 'ref' }>; value: string; set: (k: string, v: string) => void }) => {
	const { data } = useGetAllQuery({ path: box.model, limit: 500, sort: 'name', filters: box.filters || {} });
	const items = [{ value: '', label: `Any ${box.label.toLowerCase()}` }, ...(data?.doc || []).map((d: any) => ({ value: d._id, label: d.name || d.code || d._id, details: box.model === 'customers' ? [d.code, d.phone] : undefined }))];
	return (
		<Flex
			direction='column'
			minW='200px'>
			<Label>{box.label}</Label>
			<Dropdown
				size='sm'
				value={value}
				items={items}
				placeholder={`Any ${box.label.toLowerCase()}`}
				onChange={v => set(box.field, v)}
			/>
		</Flex>
	);
};

const FAR_PAST = '1970-01-01';
const FAR_FUTURE = '2100-12-31';

const DateBox = ({ field, label, value, set }: { field: string; label: string; value: string; set: (k: string, v: string) => void }) => {
	const [from0, to0] = String(value || '').split('_');
	const from = from0 && from0 !== FAR_PAST ? from0 : '';
	const to = to0 && to0 !== FAR_FUTURE ? to0 : '';
	const write = (f: string, t: string) => set(`${field}_btwn`, f || t ? `${f || FAR_PAST}_${t || FAR_FUTURE}` : '');
	return (
		<Flex direction='column'>
			<Label>{label}</Label>
			<Group attached>
				<Input
					size='sm'
					h='32px'
					type='date'
					aria-label='From date'
					value={from}
					onChange={e => write(e.target.value, to)}
				/>
				<Input
					size='sm'
					h='32px'
					type='date'
					aria-label='To date'
					value={to}
					onChange={e => write(from, e.target.value)}
				/>
			</Group>
		</Flex>
	);
};

const RangeBox = ({ box, filters, set }: { box: Extract<ListBox, { kind: 'range' }>; filters: any; set: (k: string, v: string) => void }) => (
	<Flex direction='column'>
		<Label>{box.label}</Label>
		<Group attached>
			{(['gte', 'lte'] as const).map(op => (
				<Input
					key={op}
					size='sm'
					h='32px'
					w='120px'
					type='number'
					placeholder={op === 'gte' ? 'Starts from' : 'To'}
					defaultValue={filters[`${box.field}_${op}`] || ''}
					onBlur={e => set(`${box.field}_${op}`, e.target.value)}
					onKeyDown={e => e.key === 'Enter' && set(`${box.field}_${op}`, (e.target as HTMLInputElement).value)}
				/>
			))}
		</Group>
	</Flex>
);

export default ListBar;
