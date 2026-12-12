'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Box, Button, Checkbox, Flex, Grid, Input, Text, Textarea } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/library';
import { Crumbs, Dropdown } from '@/components/library/cl';
import { HOME } from '../config/lib/constants/panel';
import { useGetAllQuery, useGetByIdQuery, usePostMutation, useUpdateByIdMutation } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { idOf, num, round2 } from './productTools';

/**
 * DiziCashier's Create New Service, in Mint's look: name, one tax category, and for each side (buying, selling)
 * "do you buy / sell it", the price and whether that price already includes the tax. The price is always stored
 * without tax (what sales and purchases add the tax to); a tax-inclusive side is typed as the "+ Tax" figure.
 */

type Side = { on: boolean; incl: boolean; typed: string };

const Label: FC<{ children: any; muted?: boolean }> = ({ children, muted }) => (
	<Text
		fontSize='sm'
		mb={1}
		fontWeight={500}
		color={muted ? 'fg.muted' : undefined}>
		{children}
	</Text>
);

const Check: FC<{ checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; children: string }> = ({ checked, disabled, onChange, children }) => (
	<Checkbox.Root
		size='sm'
		checked={checked}
		disabled={disabled}
		onCheckedChange={e => onChange(!!e.checked)}>
		<Checkbox.HiddenInput />
		<Checkbox.Control />
		<Checkbox.Label>{children}</Checkbox.Label>
	</Checkbox.Root>
);

const toBase = (s: Side, rate: number) => (s.incl ? (rate ? num(s.typed) / (1 + rate / 100) : num(s.typed)) : num(s.typed));
const toGross = (s: Side, rate: number) => (s.incl ? num(s.typed) : num(s.typed) * (1 + rate / 100));
const show = (n: number) => String(round2(n));

const ServiceForm: FC<{ id?: string; copyId?: string | null }> = ({ id, copyId }) => {
	const router = useRouter();
	const editing = !!id;
	const source = id || copyId || null;
	const doc = useGetByIdQuery({ path: 'items', id: source! }, { skip: !source });
	const taxes = useGetAllQuery({ path: 'taxes', limit: 1000 });
	const [post, { isLoading: posting }] = usePostMutation();
	const [update, { isLoading: updating }] = useUpdateByIdMutation();

	const [name, setName] = useState('');
	const [tax, setTax] = useState('');
	const [description, setDescription] = useState('');
	const [buy, setBuy] = useState<Side>({ on: true, incl: false, typed: '' });
	const [sale, setSale] = useState<Side>({ on: true, incl: false, typed: '' });

	const rates = useMemo(() => new Map(((taxes.data?.doc as any[]) || []).map(t => [String(t._id), num(t.percentage)])), [taxes.data]);
	const rate = rates.get(tax) || 0;

	useEffect(() => {
		const d: any = doc.data;
		if (!source || !d?._id || !taxes.data) return;
		const t = idOf(d.saleTax) || idOf(d.buyTax);
		const r = rates.get(t) || 0;
		const side = (on: any, incl: any, base: any): Side => {
			const isIncl = !!incl;
			const b = num(base);
			return { on: on !== false, incl: isIncl, typed: b ? show(isIncl ? b * (1 + r / 100) : b) : '' };
		};
		setName(editing ? d.name || '' : `${d.name || ''} (Copy)`);
		setTax(t);
		setDescription(d.description || '');
		setBuy(side(d.purchasable, d.buyTaxInclusive, d.buyPrice));
		setSale(side(d.sellable, d.saleTaxInclusive, d.price));
	}, [doc.data, taxes.data]); // eslint-disable-line react-hooks/exhaustive-deps

	// Ticking "includes tax" keeps the figure the user sees: the "+ Tax" box becomes the one typed into.
	const setIncl = (s: Side, set: (s: Side) => void, incl: boolean) => set({ ...s, incl, typed: s.typed === '' ? '' : show(incl ? toGross(s, rate) : toBase(s, rate)) });

	const save = async () => {
		if (!name.trim()) return toaster.create({ title: 'Give the service a name', type: 'error' });
		if (!buy.on && !sale.on) return toaster.create({ title: 'Tick buying, selling or both', type: 'error' });
		for (const [s, label] of [
			[buy, 'buying'],
			[sale, 'selling'],
		] as const)
			if (s.on && (s.typed.trim() === '' || isNaN(Number(s.typed)) || num(s.typed) < 0)) return toaster.create({ title: `Enter the ${label} price`, description: 'Use 0 or more.', type: 'error' });

		const four = (n: number) => Math.round(n * 10000) / 10000;
		const body: Record<string, any> = {
			kind: 'service',
			name: name.trim(),
			description,
			hasVariant: false,
			buyPrice: buy.on ? four(toBase(buy, rate)) : 0,
			price: sale.on ? four(toBase(sale, rate)) : 0,
		};
		// One tax category for both sides. "No tax" on a service that had one clears it ('' is stored as none).
		const d0: any = doc.data || {};
		if (tax) {
			body.saleTax = tax;
			body.buyTax = tax;
		} else if (editing) {
			if (idOf(d0.saleTax)) body.saleTax = '';
			if (idOf(d0.buyTax)) body.buyTax = '';
		}
		// The four switches are sent only when they differ from the defaults (or were saved before), so a plain
		// service still saves on a backend that doesn't know them yet.
		const d: any = doc.data || {};
		const flags: [string, boolean, boolean][] = [
			['purchasable', buy.on, true],
			['sellable', sale.on, true],
			['buyTaxInclusive', buy.on && buy.incl, false],
			['saleTaxInclusive', sale.on && sale.incl, false],
		];
		for (const [k, v, def] of flags) if (v !== def || (editing && d[k] !== undefined)) body[k] = v;

		const res: any = editing ? await update({ path: 'items', id: id!, body }) : await post({ path: 'items', body });
		if (res?.error) return toaster.create({ title: 'Not saved', description: res.error?.data?.message || 'Try again.', type: 'error' });
		toaster.create({ title: editing ? 'Saved' : 'Added', type: 'success' });
		router.push('/items?kind=service');
	};

	const priceRow = (s: Side, set: (s: Side) => void, side: 'Buying' | 'Selling', ask: string) => {
		const gross = s.typed === '' ? '' : show(toGross(s, rate));
		const base = s.typed === '' ? '' : show(toBase(s, rate));
		return (
			<Grid
				templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
				columnGap={6}
				rowGap={3}>
				<Check
					checked={s.on}
					onChange={on => set({ ...s, on })}>
					{ask}
				</Check>
				<Check
					checked={s.incl}
					disabled={!s.on}
					onChange={incl => setIncl(s, set, incl)}>
					{`Is ${side} Price Tax Inclusive?`}
				</Check>
				<Box>
					<Label muted={!s.on}>{`${side} Price *`}</Label>
					<Input
						size='sm'
						type='number'
						min={0}
						step='any'
						textAlign='right'
						disabled={!s.on}
						readOnly={s.incl}
						bg={s.incl ? 'bg.muted' : undefined}
						value={s.incl ? base : s.typed}
						onChange={e => set({ ...s, typed: e.target.value })}
						placeholder='0'
					/>
				</Box>
				<Box>
					<Label muted={!s.on}>{`${side} Price + Tax *`}</Label>
					<Input
						size='sm'
						type='number'
						min={0}
						step='any'
						textAlign='right'
						disabled={!s.on}
						readOnly={!s.incl}
						bg={!s.incl ? 'bg.muted' : undefined}
						value={s.incl ? s.typed : gross}
						onChange={e => set({ ...s, typed: e.target.value })}
						placeholder='0'
					/>
				</Box>
			</Grid>
		);
	};

	const title = editing ? 'Edit Service' : 'Create New Service';

	return (
		<Layout
			title={title}
			path='items?kind=service'>
			<Flex
				direction='column'
				gap={5}
				pb={10}
				maxW='900px'>
				<Crumbs
					data={[
						{ href: HOME, title: 'Home' },
						{ href: '/items?kind=service', title: 'Services' },
						{ href: '', title },
					]}
				/>
				<Box
					borderWidth='1px'
					borderColor='border.muted'
					rounded='md'
					p={5}>
					<Flex
						direction='column'
						gap={6}>
						<Box>
							<Label>Service Name *</Label>
							<Input
								size='sm'
								value={name}
								autoFocus={!editing}
								onChange={e => setName(e.target.value)}
							/>
						</Box>
						<Box>
							<Label>Tax</Label>
							<Dropdown
								size='sm'
								value={tax}
								onChange={setTax}
								placeholder='No tax'
								items={[{ value: '', label: 'No tax' }, ...((taxes.data?.doc as any[]) || []).map(t => ({ value: String(t._id), label: `${t.name}` }))]}
							/>
						</Box>
						{priceRow(buy, setBuy, 'Buying', 'Do you purchase this service?')}
						{priceRow(sale, setSale, 'Selling', 'Do you sell this service?')}
						<Box>
							<Label>Description</Label>
							<Textarea
								size='sm'
								rows={3}
								value={description}
								onChange={e => setDescription(e.target.value)}
							/>
						</Box>
					</Flex>
				</Box>
				<Flex
					gap={3}
					pt={4}
					borderTopWidth='1px'
					borderColor='border.muted'>
					<Button
						size='sm'
						loading={posting || updating}
						onClick={save}>
						Save
					</Button>
					<Button
						size='sm'
						variant='outline'
						onClick={() => router.push('/items?kind=service')}>
						Cancel
					</Button>
				</Flex>
			</Flex>
		</Layout>
	);
};

export default ServiceForm;
