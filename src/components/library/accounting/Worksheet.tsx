'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Box, Button, Checkbox, Flex, Grid, IconButton, Input, Table, Text, Textarea } from '@chakra-ui/react';
import { Plus, Trash2, UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton, Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { styles } from '@/components/library/config';
import { useGetAllQuery, useGetByIdQuery, usePostMutation, useUpdateByIdMutation } from '@/components/library/store';
import VDataMenu from '@/components/library/utils/inputs/VDataMenu.new';
import { toaster } from '@/components/ui/toaster';
import { idOf, money, num, rateMap, round2, unitOf } from './productTools';
import { invoicePrintPath } from '../config/lib/constants/panel';

/**
 * DiziCashier's Make Sale / Make Purchase worksheet (AC-07 / AC-09), in Mint's look: the trader picked (or added on
 * the spot) with their contact shown, a product table typed in place that grows a new row as the last one is filled,
 * the totals on the left (Grand Total, Tax, Discount, …, Net, Due) and the payment rows on the right — Cash, Bank and
 * Mobile Banking, then any more. The books work out stock, cost, status and the journal when it is saved.
 */

export type WorksheetMode = 'sale' | 'purchase';

type Line = { product: string; productName: string; unit: string; quantity: number | ''; price: number | ''; taxRate: number; sellingPrice?: number | '' };
type Pay = { type: 'cash' | 'bank' | 'mobile'; id: string; name: string; amount: number | '' };

const HEAD_CSS = { '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', py: 2, h: '36px', borderBottomWidth: 0 } };
const TYPES: { value: Pay['type']; label: string }[] = [
	{ value: 'cash', label: 'Cash' },
	{ value: 'bank', label: 'Bank' },
	{ value: 'mobile', label: 'Mobile Banking' },
];
/** A purchase pays from an account; its group says which row it belongs to. */
const GROUP_OF: Record<Pay['type'], string> = { cash: 'cash', bank: 'bank', mobile: 'mobile_bank' };

const today = () => new Date().toISOString().slice(0, 10);
const blankLine = (): Line => ({ product: '', productName: '', unit: '', quantity: '', price: '', taxRate: 0 });
const blankPays = (): Pay[] => TYPES.map(t => ({ type: t.value, id: '', name: '', amount: '' }));
const lineTotal = (l: Line) => round2(num(l.quantity) * num(l.price));

const Label: FC<{ children: any; required?: boolean }> = ({ children, required }) => (
	<Text
		fontSize='xs'
		color='fg.muted'
		mb={1}>
		{children}
		{required && (
			<Text
				as='span'
				color='red.500'>
				{' '}
				*
			</Text>
		)}
	</Text>
);

const SumRow: FC<{ label: string; children: any; strong?: boolean }> = ({ label, children, strong }) => (
	<Flex
		align='center'
		justify='space-between'
		gap={4}
		minH='34px'>
		<Text
			fontSize='sm'
			color={strong ? 'fg' : 'fg.muted'}
			fontWeight={strong ? 600 : 400}>
			{label}
		</Text>
		<Box
			w='180px'
			textAlign='right'
			fontVariantNumeric='tabular-nums'
			fontWeight={strong ? 600 : 400}>
			{children}
		</Box>
	</Flex>
);

const NumBox: FC<{ value: number | ''; onChange: (v: number | '') => void; label: string; w?: string }> = ({ value, onChange, label, w = '180px' }) => (
	<Input
		size='sm'
		w={w}
		type='number'
		min={0}
		step='any'
		textAlign='right'
		fontVariantNumeric='tabular-nums'
		aria-label={label}
		placeholder='0'
		value={value}
		onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))}
	/>
);

/** DiziCashier's Quick Customer / Quick Supplier: the trader made in place and picked. */
const QuickTrader: FC<{ kind: 'customer' | 'supplier'; open: boolean; onClose: () => void; onMade: (doc: any) => void }> = ({ kind, open, onClose, onMade }) => {
	const [form, setForm] = useState<Record<string, string>>({});
	const [post, { isLoading }] = usePostMutation();
	const word = kind === 'customer' ? 'Customer' : 'Supplier';
	const set = (k: string) => (e: any) => setForm(f => ({ ...f, [k]: e.target.value }));
	const save = async () => {
		if (!form.name?.trim()) {
			toaster.create({ title: `Name the ${kind}`, type: 'error' });
			return;
		}
		const res: any = await post({ path: 'traders', body: { kind, isActive: true, ...form, name: form.name.trim() } });
		if (res?.error) {
			toaster.create({ title: `${word} not saved`, description: res.error?.data?.message || 'Try again.', type: 'error' });
			return;
		}
		const doc = res.data?.doc || res.data;
		toaster.create({ title: `${word} created`, type: 'success' });
		setForm({});
		onMade(doc);
	};
	const fields: [string, string, boolean?][] = [
		['name', 'Name', true],
		['traderCode', 'Code'],
		['contactPerson', 'Contact Person'],
		['contactNo', 'Contact No'],
		['email', 'Email'],
		['bin', 'BIN'],
	];
	return (
		<Dialog
			isOpen={open}
			onClose={() => !isLoading && onClose()}
			forceModal>
			<DialogHeader
				divider
				icon={<UserPlus size={17} strokeWidth={1.75} />}
				description={`Add a ${kind} without leaving the ${kind === 'customer' ? 'sale' : 'purchase'}.`}>
				Quick {word}
			</DialogHeader>
			<DialogCloseButton />
			<DialogBody>
				<Flex
					direction='column'
					gap={3}>
					{fields.map(([k, l, req]) => (
						<Box key={k}>
							<Label required={req}>{l}</Label>
							<Input
								size='sm'
								value={form[k] || ''}
								onChange={set(k)}
								autoFocus={k === 'name'}
							/>
						</Box>
					))}
					<Box>
						<Label>Address</Label>
						<Textarea
							size='sm'
							rows={2}
							value={form.address || ''}
							onChange={set('address')}
						/>
					</Box>
					{kind === 'customer' && (
						<Box>
							<Label>Shipping Address</Label>
							<Textarea
								size='sm'
								rows={2}
								value={form.shippingAddress || ''}
								onChange={set('shippingAddress')}
							/>
						</Box>
					)}
				</Flex>
			</DialogBody>
			<DialogFooter>
				<DiscardButton
					onClick={onClose}
					disabled={isLoading}>
					Cancel
				</DiscardButton>
				<Button
					{...(styles.MODAL_BUTTON as any)}
					loading={isLoading}
					onClick={save}>
					Save
				</Button>
			</DialogFooter>
		</Dialog>
	);
};

/** With `id`, the worksheet opens that sale or purchase and saves it back (the books undo and re-post it). */
const Worksheet: FC<{ mode: WorksheetMode; id?: string }> = ({ mode, id }) => {
	const sale = mode === 'sale';
	const route = sale ? 'sales' : 'purchases';
	const traderKind = sale ? 'customer' : 'supplier';
	const router = useRouter();
	const [post] = usePostMutation();
	const [update] = useUpdateByIdMutation();
	const editing = !!id;

	const [date, setDate] = useState(today());
	const [warehouse, setWarehouse] = useState('');
	const [picked, setTrader] = useState<any>(null);
	// The picker and a saved record carry only part of a trader: the full one (contact, address, balance) once fetched.
	const traderDoc = useGetByIdQuery({ path: 'traders', id: picked?._id }, { skip: !picked?._id });
	const trader = picked && traderDoc.data?._id === picked._id ? { ...picked, ...traderDoc.data } : picked;
	const [quick, setQuick] = useState(false);
	const [deliverLater, setDeliverLater] = useState(false);
	const [deliveryDate, setDeliveryDate] = useState('');
	const [invoiceNo, setInvoiceNo] = useState('');
	const [updateBuyingPrice, setUpdateBuyingPrice] = useState(false);
	const [lines, setLines] = useState<Line[]>([blankLine()]);
	const [discount, setDiscount] = useState<number | ''>('');
	const [percent, setPercent] = useState(false);
	const [roundUp, setRoundUp] = useState<number | ''>('');
	const [shipping, setShipping] = useState<number | ''>('');
	const [pays, setPays] = useState<Pay[]>(blankPays());
	const [note, setNote] = useState('');
	const [saving, setSaving] = useState<'' | 'save' | 'new' | 'print'>('');

	const { data: settings } = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const currency = settings?.doc?.[0]?.currency || '৳';
	const taxes = useGetAllQuery({ path: 'tax-categories', limit: 1000 });
	const rates = useMemo(() => rateMap(taxes.data?.doc), [taxes.data]);
	const warehouses = useGetAllQuery({ path: 'warehouses', limit: 1000, sort: 'name' });
	// A sale is paid into a payment method; a purchase is paid from a cash, bank or mobile bank account.
	const methods = useGetAllQuery(
		sale ? { path: 'payment-methods', limit: 1000, sort: 'name' } : { path: 'accounts', limit: 1000, sort: 'name' }
	);

	// The default warehouse, and the cash row's first method (DiziCashier starts Cash at Petty Cash).
	useEffect(() => {
		if (warehouse) return;
		const list: any[] = warehouses.data?.doc || [];
		const pick = list.find(w => w.isDefault) || list[0];
		if (pick) setWarehouse(String(pick._id));
	}, [warehouses.data, warehouse]);

	const methodsOf = (type: Pay['type']) =>
		((methods.data?.doc || []) as any[]).filter(m => (sale ? m.paymentType === type && m.isActive !== false : m.group === GROUP_OF[type]));
	useEffect(() => {
		if (!methods.data) return;
		setPays(ps =>
			ps.map(p => {
				if (p.type !== 'cash' || p.id) return p;
				const all = methodsOf('cash');
				const m = all.find(x => /petty/i.test(x.name)) || all[0];
				return m ? { ...p, id: String(m._id), name: m.name } : p;
			})
		);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [methods.data]);

	// ── Editing: the record laid back onto the worksheet once, after the payment choices it names have loaded ──
	const record = useGetByIdQuery({ path: route, id }, { skip: !id });
	const [loaded, setLoaded] = useState(false);
	const traderRef = record.data ? record.data[sale ? 'customer' : 'supplier'] : null;
	const traderId = idOf(traderRef);
	useEffect(() => {
		const d = record.data;
		if (!editing || loaded || !d || !methods.data) return;
		setDate(String(d.date || '').slice(0, 10) || today());
		if (d.warehouse) setWarehouse(idOf(d.warehouse));
		setTrader(traderRef && typeof traderRef === 'object' ? traderRef : traderId ? { _id: traderId } : null);
		setNote(d.note || '');
		setDiscount(num(d.discount) || '');
		const items: any[] = d.items || [];
		setLines([
			...items.map((it): Line => ({
				product: idOf(it.product),
				productName: it.productName || '',
				unit: '',
				quantity: num(it.quantity),
				price: num(it.price),
				taxRate: num(it.taxRate),
				...(sale ? {} : { sellingPrice: (num(it.sellingPrice) || '') as number | '' }),
			})),
			blankLine(),
		]);
		// Each saved payment goes to its type's row; a second one of a type gets a row of its own.
		const all: any[] = methods.data?.doc || [];
		const rows = blankPays();
		for (const p of (d.payments || []) as any[]) {
			const pid = idOf(sale ? p.paymentMethod : p.account);
			const m = all.find(x => String(x._id) === pid);
			const type: Pay['type'] = sale
				? (p.paymentType || m?.paymentType || 'cash')
				: ((Object.keys(GROUP_OF) as Pay['type'][]).find(t => GROUP_OF[t] === m?.group) || 'cash');
			const pay: Pay = { type, id: pid, name: (sale ? p.methodName : p.accountName) || m?.name || '', amount: num(p.amount) };
			const slot = rows.findIndex((r, i) => i < TYPES.length && r.type === type && !r.amount);
			if (slot >= 0) rows[slot] = pay;
			else rows.push(pay);
		}
		setPays(rows);
		if (sale) {
			setDeliverLater(!!d.deliverLater);
			setDeliveryDate(d.deliveryDate ? String(d.deliveryDate).slice(0, 10) : '');
			setPercent(d.discountType === 'percent');
			setRoundUp(num(d.roundUpDiscount) || '');
			setShipping(num(d.shippingCharge) || '');
		} else {
			setInvoiceNo(d.supplierInvoiceNo || '');
			setUpdateBuyingPrice(!!d.updateBuyingPrice);
		}
		setLoaded(true);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [record.data, methods.data, editing, loaded]);

	// ── Lines ──
	const setLine = (i: number, patch: Partial<Line>) =>
		setLines(ls => {
			const next = ls.map((l, j) => (j === i ? { ...l, ...patch } : l));
			// The last row filled grows a new blank one, as DiziCashier does.
			if (next[next.length - 1].product) next.push(blankLine());
			return next;
		});
	const pickProduct = (i: number, doc: any) => {
		if (!doc?._id) {
			setLine(i, blankLine());
			return;
		}
		const side = sale ? 'sellingTax' : 'buyingTax';
		const tax = doc[side];
		const rate = doc.taxInclusive ? 0 : tax && typeof tax === 'object' && tax.percentage != null ? num(tax.percentage) : rates.get(idOf(tax)) || 0;
		setLine(i, {
			product: String(doc._id),
			productName: doc.name || '',
			unit: unitOf(doc),
			quantity: 1,
			price: num(sale ? doc.sellingPrice : doc.buyingPrice),
			taxRate: rate,
			sellingPrice: sale ? undefined : num(doc.sellingPrice) || '',
		});
	};
	const removeLine = (i: number) =>
		setLines(ls => {
			const next = ls.filter((_, j) => j !== i);
			return next.length ? next : [blankLine()];
		});
	const filled = lines.filter(l => l.product);

	// ── Totals (the books' own formulas: netReceivable / netPayable, due) ──
	const grand = round2(filled.reduce((s, l) => s + lineTotal(l), 0));
	const tax = round2(filled.reduce((s, l) => s + (lineTotal(l) * l.taxRate) / 100, 0));
	const discountAmount = sale && percent ? round2((grand * num(discount)) / 100) : num(discount);
	const net = round2(grand + tax - discountAmount - (sale ? num(roundUp) - num(shipping) : 0));
	const paid = round2(pays.reduce((s, p) => s + num(p.amount), 0));
	const due = round2(net - paid);

	const setPay = (i: number, patch: Partial<Pay>) => setPays(ps => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));

	const reset = () => {
		setTrader(null);
		setDeliverLater(false);
		setDeliveryDate('');
		setInvoiceNo('');
		setUpdateBuyingPrice(false);
		setLines([blankLine()]);
		setDiscount('');
		setPercent(false);
		setRoundUp('');
		setShipping('');
		setPays(ps => blankPays().map(p => (p.type === 'cash' ? { ...p, id: ps.find(x => x.type === 'cash')?.id || '', name: ps.find(x => x.type === 'cash')?.name || '' } : p)));
		setNote('');
	};

	const save = async (then: 'save' | 'new' | 'print') => {
		const problem = !trader?._id
			? `Choose a ${traderKind}`
			: !filled.length
			? 'Add a product'
			: filled.find(l => !(num(l.quantity) > 0))
			? `Give ${filled.find(l => !(num(l.quantity) > 0))!.productName} a quantity`
			: pays.find(p => num(p.amount) > 0 && !p.id)
			? `Choose where the ${TYPES.find(t => t.value === pays.find(p => num(p.amount) > 0 && !p.id)!.type)!.label} payment goes`
			: '';
		if (problem) {
			toaster.create({ title: problem, type: 'error' });
			return;
		}
		const items = filled.map(l => ({
			product: l.product,
			productName: l.productName,
			quantity: num(l.quantity),
			price: num(l.price),
			discount: 0,
			taxRate: l.taxRate,
			...(sale ? {} : { sellingPrice: num(l.sellingPrice) || undefined }),
			total: lineTotal(l),
		}));
		const payments = pays
			.filter(p => num(p.amount) > 0)
			.map(p =>
				sale
					? { paymentMethod: p.id, methodName: p.name, paymentType: p.type, amount: num(p.amount) }
					: { account: p.id, accountName: p.name, amount: num(p.amount) }
			);
		const body: Record<string, any> = sale
			? {
					date,
					customer: trader._id,
					contactNo: trader.contactNo || '',
					warehouse: warehouse || undefined,
					deliverLater,
					deliveryDate: deliverLater && deliveryDate ? deliveryDate : undefined,
					items,
					taxAmount: tax,
					discountType: percent ? 'percent' : 'amount',
					discount: num(discount),
					roundUpDiscount: num(roundUp),
					shippingCharge: num(shipping),
					payments,
					note,
			  }
			: {
					date,
					supplier: trader._id,
					supplierInvoiceNo: invoiceNo,
					warehouse: warehouse || undefined,
					items,
					taxAmount: tax,
					discount: num(discount),
					payments,
					updateBuyingPrice,
					note,
			  };
		// Save & Print: the tab opens now, while the click still counts, and gets the invoice's address once saved.
		const tab = then === 'print' ? window.open('', '_blank') : null;
		setSaving(then);
		const invalidate = ['traders', 'products', 'accounts', 'stocks'];
		const res: any = editing ? await update({ path: route, id: id!, body, invalidate }) : await post({ path: route, body, invalidate });
		setSaving('');
		if (res?.error) {
			tab?.close();
			toaster.create({ title: `${sale ? 'Sale' : 'Purchase'} not saved`, description: res.error?.data?.message || 'Try again.', type: 'error' });
			return;
		}
		toaster.create({ title: editing ? (sale ? 'Invoice updated' : 'Purchase updated') : sale ? 'Invoice created' : 'Purchase created', type: 'success' });
		if (tab) {
			const saved = res?.data?._id || res?.data?.doc?._id || id;
			if (saved) tab.location.href = invoicePrintPath(route, String(saved));
			else tab.close();
		}
		if (then === 'new') reset();
		else router.push(`/${route}`);
	};

	const warehouseItems = ((warehouses.data?.doc || []) as any[]).map(w => ({ value: String(w._id), label: w.name }));
	const word = sale ? 'Customer' : 'Supplier';

	return (
		<Layout
			title={editing ? `Edit ${sale ? 'Sale' : 'Purchase'}${record.data?.code ? ` ${record.data.code}` : ''}` : sale ? 'Create New Sale' : 'Create New Purchase'}
			path={editing ? `${route}/edit/${id}` : `${route}/new`}>
			<Flex
				direction='column'
				gap={6}
				pb={10}>
				{/* Date, warehouse, trader */}
				<Grid
					templateColumns={{ base: '1fr', md: '1fr 1fr' }}
					gap={5}>
					<Flex
						direction='column'
						gap={4}>
						<Box maxW='240px'>
							<Label required>Date</Label>
							<Input
								size='sm'
								type='date'
								value={date}
								onChange={e => setDate(e.target.value)}
							/>
						</Box>
						<Box>
							<Label required>{word}</Label>
							<Flex
								gap={2}
								align='center'>
								<Box flex='1'>
									<VDataMenu
										label=''
										name={traderKind}
										model='traders'
										type='object'
										value={trader?._id}
										item={{ optionFilters: [{ field: 'kind', value: traderKind }] }}
										formData={{}}
										placeholder={`Search ${word}`}
										onChange={(e: any) => setTrader(e?.target?.value?._id ? e.target.value : null)}
									/>
								</Box>
								<Button
									size='sm'
									variant='outline'
									onClick={() => setQuick(true)}>
									<Plus size={14} /> New {word}
								</Button>
							</Flex>
						</Box>
						<Grid
							templateColumns='110px 1fr'
							rowGap={1.5}
							fontSize='sm'>
							<Text color='fg.muted'>{word}:</Text>
							<Text fontWeight={600}>{trader?.name || ''}</Text>
							<Text color='fg.muted'>Contact No:</Text>
							<Text fontWeight={600}>{trader?.contactNo || ''}</Text>
							<Text color='fg.muted'>Address:</Text>
							<Text>{trader?.address || ''}</Text>
							{trader && num(trader.balance) !== 0 && (
								<>
									<Text color='fg.muted'>Balance:</Text>
									<Text
										fontVariantNumeric='tabular-nums'
										color={num(trader.balance) > 0 ? 'red.500' : 'green.600'}>
										{currency} {money(Math.abs(num(trader.balance)))} {num(trader.balance) > 0 ? (sale ? 'due' : 'advance') : sale ? 'advance' : 'due'}
									</Text>
								</>
							)}
						</Grid>
					</Flex>
					<Flex
						direction='column'
						gap={4}>
						<Box maxW='360px'>
							<Label>Warehouse</Label>
							<Dropdown
								size='sm'
								value={warehouse}
								onChange={setWarehouse}
								placeholder='Warehouse'
								items={warehouseItems}
							/>
						</Box>
						{sale ? (
							<>
								<Checkbox.Root
									size='sm'
									checked={deliverLater}
									onCheckedChange={e => setDeliverLater(!!e.checked)}>
									<Checkbox.HiddenInput />
									<Checkbox.Control />
									<Checkbox.Label>Deliver Products Later?</Checkbox.Label>
								</Checkbox.Root>
								{deliverLater && (
									<Box maxW='240px'>
										<Label>Delivery Date</Label>
										<Input
											size='sm'
											type='date'
											value={deliveryDate}
											onChange={e => setDeliveryDate(e.target.value)}
										/>
									</Box>
								)}
							</>
						) : (
							<>
								<Box maxW='360px'>
									<Label>Supplier Invoice No</Label>
									<Input
										size='sm'
										value={invoiceNo}
										onChange={e => setInvoiceNo(e.target.value)}
									/>
								</Box>
								<Checkbox.Root
									size='sm'
									checked={updateBuyingPrice}
									onCheckedChange={e => setUpdateBuyingPrice(!!e.checked)}>
									<Checkbox.HiddenInput />
									<Checkbox.Control />
									<Checkbox.Label>Update products’ buying price</Checkbox.Label>
								</Checkbox.Root>
							</>
						)}
					</Flex>
				</Grid>

				{/* Product Description */}
				<Box>
					<Text
						fontWeight={600}
						mb={2}>
						Product Description
					</Text>
					<Box overflowX='auto'>
						<Table.Root size='sm'>
							<Table.Header>
								<Table.Row
									bg='accent.solid'
									css={HEAD_CSS}>
									<Table.ColumnHeader w='32px'>#</Table.ColumnHeader>
									<Table.ColumnHeader>Product</Table.ColumnHeader>
									<Table.ColumnHeader
										textAlign='right'
										w='140px'>
										Quantity
									</Table.ColumnHeader>
									<Table.ColumnHeader
										textAlign='right'
										w='130px'>
										Price ({currency})
									</Table.ColumnHeader>
									{!sale && (
										<Table.ColumnHeader
											textAlign='right'
											w='130px'>
											Selling Price ({currency})
										</Table.ColumnHeader>
									)}
									<Table.ColumnHeader
										textAlign='right'
										w='130px'>
										Sub Total ({currency})
									</Table.ColumnHeader>
									<Table.ColumnHeader
										textAlign='right'
										w='60px'>
										Action
									</Table.ColumnHeader>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{lines.map((l, i) => (
									<Table.Row key={i}>
										<Table.Cell color='fg.muted'>{i + 1}.</Table.Cell>
										<Table.Cell minW='240px'>
											<VDataMenu
												label=''
												name={`line-${i}`}
												model='products'
												type='object'
												value={l.product}
												item={{ optionFilters: [{ field: sale ? 'sellable' : 'purchasable', value: 'true' }] }}
												formData={{}}
												placeholder='Search Product'
												onChange={(e: any) => pickProduct(i, e?.target?.value)}
											/>
										</Table.Cell>
										<Table.Cell>
											<Flex
												align='center'
												gap={1.5}
												justify='flex-end'>
												<NumBox
													w='80px'
													label={`Quantity of ${l.productName || 'line'}`}
													value={l.quantity}
													onChange={v => setLine(i, { quantity: v })}
												/>
												<Text
													fontSize='xs'
													color='fg.muted'
													minW='28px'>
													{l.unit}
												</Text>
											</Flex>
										</Table.Cell>
										<Table.Cell>
											<NumBox
												w='110px'
												label={`Price of ${l.productName || 'line'}`}
												value={l.price}
												onChange={v => setLine(i, { price: v })}
											/>
										</Table.Cell>
										{!sale && (
											<Table.Cell>
												<NumBox
													w='110px'
													label={`Selling price of ${l.productName || 'line'}`}
													value={l.sellingPrice ?? ''}
													onChange={v => setLine(i, { sellingPrice: v })}
												/>
											</Table.Cell>
										)}
										<Table.Cell
											textAlign='right'
											fontVariantNumeric='tabular-nums'>
											{l.product ? money(lineTotal(l)) : ''}
										</Table.Cell>
										<Table.Cell textAlign='right'>
											<IconButton
												aria-label='Remove line'
												size='xs'
												variant='ghost'
												colorPalette='red'
												disabled={lines.length === 1 && !l.product}
												onClick={() => removeLine(i)}>
												<Trash2 size={14} />
											</IconButton>
										</Table.Cell>
									</Table.Row>
								))}
							</Table.Body>
						</Table.Root>
					</Box>
					<Flex
						justify='flex-end'
						mt={2}>
						<Button
							size='xs'
							variant='outline'
							onClick={() => setLines(ls => [...ls, blankLine()])}>
							<Plus size={12} /> Add Product
						</Button>
					</Flex>
				</Box>

				{/* Totals and payments */}
				<Grid
					templateColumns={{ base: '1fr', lg: '1fr 1fr' }}
					gap={8}>
					<Flex
						direction='column'
						gap={1}>
						<SumRow label={`Grand Total (${currency})`}>{money(grand)}</SumRow>
						<SumRow label={`Tax Amount (${currency})`}>{money(tax)}</SumRow>
						<SumRow label={sale ? `Discount (${percent ? '%' : currency})` : `Discount (${currency})`}>
							<Flex
								gap={1.5}
								justify='flex-end'>
								<NumBox
									w={sale ? '124px' : '180px'}
									label='Discount'
									value={discount}
									onChange={setDiscount}
								/>
								{sale && (
									<Button
										size='sm'
										variant='outline'
										w='50px'
										aria-label={percent ? 'Discount in percent; switch to amount' : 'Discount as an amount; switch to percent'}
										onClick={() => setPercent(p => !p)}>
										{percent ? '%' : currency}
									</Button>
								)}
							</Flex>
						</SumRow>
						{sale && (
							<>
								<SumRow label={`Round-Up Discount (${currency})`}>
									<NumBox
										label='Round-up discount'
										value={roundUp}
										onChange={setRoundUp}
									/>
								</SumRow>
								<SumRow label={`Shipping (${currency})`}>
									<NumBox
										label='Shipping charge'
										value={shipping}
										onChange={setShipping}
									/>
								</SumRow>
							</>
						)}
						<Box
							borderTopWidth='1px'
							mt={2}
							pt={2}>
							<SumRow
								strong
								label={`${sale ? 'Net Receivable' : 'Net Payable'} (${currency})`}>
								{money(net)}
							</SumRow>
							<SumRow
								strong
								label={`Due Amount (${currency})`}>
								<Text
									as='span'
									color={due > 0 ? 'red.500' : undefined}>
									{money(due)}
								</Text>
							</SumRow>
						</Box>
					</Flex>

					<Box
						borderWidth='1px'
						borderRadius='md'
						p={4}>
						<Text
							fontWeight={600}
							mb={3}>
							Payments
						</Text>
						<Flex
							direction='column'
							gap={2}>
							{pays.map((p, i) => {
								const fixed = i < TYPES.length;
								const options = methodsOf(p.type).map((m: any) => ({ value: String(m._id), label: m.name }));
								return (
									<Flex
										key={i}
										align='center'
										gap={2}>
										<Box w='130px'>
											{fixed ? (
												<Text fontSize='sm'>{TYPES.find(t => t.value === p.type)!.label}</Text>
											) : (
												<Dropdown
													size='sm'
													value={p.type}
													onChange={v => setPay(i, { type: v as Pay['type'], id: '', name: '' })}
													items={TYPES.map(t => ({ value: t.value, label: t.label }))}
												/>
											)}
										</Box>
										<Box flex='1'>
											<Dropdown
												size='sm'
												value={p.id}
												placeholder={sale ? 'Deposit To' : 'Pay From'}
												onChange={v => setPay(i, { id: v, name: options.find(o => o.value === v)?.label || '' })}
												items={options}
											/>
										</Box>
										<NumBox
											w='110px'
											label={`${TYPES.find(t => t.value === p.type)!.label} amount`}
											value={p.amount}
											onChange={v => setPay(i, { amount: v })}
										/>
										<IconButton
											aria-label='Remove payment'
											size='xs'
											variant='ghost'
											colorPalette='red'
											visibility={fixed ? 'hidden' : 'visible'}
											onClick={() => setPays(ps => ps.filter((_, j) => j !== i))}>
											<Trash2 size={14} />
										</IconButton>
									</Flex>
								);
							})}
						</Flex>
						<Flex
							align='center'
							justify='space-between'
							mt={4}
							gap={3}>
							<Button
								size='xs'
								variant='outline'
								onClick={() => setPays(ps => [...ps, { type: 'cash', id: '', name: '', amount: '' }])}>
								<Plus size={12} /> Add Payment
							</Button>
							<Text
								fontSize='sm'
								fontVariantNumeric='tabular-nums'>
								Total Amount ({currency}): <b>{money(paid)}</b>
							</Text>
						</Flex>
					</Box>
				</Grid>

				<Box>
					<Label>Note</Label>
					<Textarea
						size='sm'
						rows={2}
						value={note}
						onChange={e => setNote(e.target.value)}
					/>
				</Box>

				<Flex
					gap={3}
					pt={4}
					borderTopWidth='1px'
					borderColor='border.muted'
					wrap='wrap'>
					<Button
						size='sm'
						loading={saving === 'save'}
						disabled={!!saving}
						onClick={() => save('save')}>
						Save
					</Button>
					{!editing && (
					<Button
						size='sm'
						variant='outline'
						loading={saving === 'new'}
						disabled={!!saving}
						onClick={() => save('new')}>
						Save & New
					</Button>
					)}
					{sale && (
						<Button
							size='sm'
							variant='outline'
							loading={saving === 'print'}
							disabled={!!saving}
							onClick={() => save('print')}>
							Save & Print
						</Button>
					)}
					<Button
						size='sm'
						variant='outline'
						colorPalette='red'
						disabled={!!saving}
						onClick={() => router.push(`/${route}`)}>
						Cancel
					</Button>
				</Flex>
			</Flex>

			<QuickTrader
				kind={traderKind}
				open={quick}
				onClose={() => setQuick(false)}
				onMade={doc => {
					setTrader(doc);
					setQuick(false);
				}}
			/>
		</Layout>
	);
};

export default Worksheet;
