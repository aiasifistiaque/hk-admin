'use client';

import { FC } from 'react';
import { Box, Button, Flex, IconButton, Input, Table, Text } from '@chakra-ui/react';
import { Plus, Trash2 } from 'lucide-react';
import { Dropdown } from '@/components/library/cl';
import { useGetAllQuery } from '@/components/library/store';
import mainApi from '../store/services/mainApi';
import { money, num, round2 } from './productTools';

/**
 * Shared parts of DiziCashier's Return sold product, Return customer product, Purchase Return and Exchange sold
 * product pages (HK-21): the slip lookup, the "lines to return" table and the totals worked out the way the backend's
 * createSaleReturn / createPurchaseReturn do (unit price × qty, the line's share of the slip discount reverted, its VAT
 * added back, minus a round-up discount).
 */

/** A backend that predates `productName` on return-prep lines names them by the variant alone: take the product's name from the slip itself. */
const withNames = (prep: any, sale: any) => {
	if (!prep?.items || !Array.isArray(sale?.items)) return prep;
	const names = new Map<string, any>();
	for (const it of sale.items) names.set(`${String(it._id?._id || it._id || it.item || '')}:${String(it.variantId || '')}`, it);
	return {
		...prep,
		items: prep.items.map((l: any) => {
			if (l.productName) return l;
			const it = names.get(`${String(l.item?._id || l.item || '')}:${String(l.variantId || '')}`);
			return it ? { ...l, productName: it.name, variantName: it.variantName } : l;
		}),
	};
};

export const kitApi = mainApi.injectEndpoints({
	overrideExisting: true,
	endpoints: b => ({
		findSlip: b.mutation<any, { route: 'sales' | 'purchases'; invoice: string }>({
			async queryFn({ route, invoice }, _a, _e, baseQuery) {
				// An older link names the slip by its id (/sale-exchanges/add?invoice=<id>).
				if (/^[a-f0-9]{24}$/i.test(invoice)) {
					const [byId, sale]: any[] = await Promise.all([baseQuery({ url: `${route}/${invoice}/return-prep` }), baseQuery({ url: `${route}/${invoice}` })]);
					if (!byId.error) return { data: withNames(byId.data?.doc || byId.data, sale.data?.doc || sale.data) };
				}
				const found: any = await baseQuery({ url: route, params: { search: invoice, limit: 20 } });
				if (found.error) return { error: found.error };
				const hit = ((found.data?.doc || []) as any[]).find(d => String(d.invoice).toLowerCase() === invoice.toLowerCase());
				if (!hit) return { error: { status: 404, data: { message: `No slip ${invoice}` } } as any };
				const prep: any = await baseQuery({ url: `${route}/${hit._id}/return-prep` });
				return prep.error ? { error: prep.error } : { data: withNames(prep.data?.doc || prep.data, hit) };
			},
		}),
		// A customer's sale slips that still have something to return, each with its lines (return-prep).
		customerSaleSlips: b.mutation<any[], string>({
			async queryFn(customer, _a, _e, baseQuery) {
				const list: any = await baseQuery({ url: `sales/customer/${customer}/invoices` });
				if (list.error) return { error: list.error };
				const open = ((list.data?.doc || []) as any[]).filter(s => num(s.returnableItems) > 0).slice(0, 40);
				const preps = await Promise.all(
					open.map(async s => {
						const [p, sale]: any[] = await Promise.all([baseQuery({ url: `sales/${s._id}/return-prep` }), baseQuery({ url: `sales/${s._id}` })]);
						const doc = p.data?.doc || p.data;
						return doc ? withNames(doc, sale.data?.doc || sale.data) : null;
					}),
				);
				return { data: preps.filter(Boolean) };
			},
		}),
		saveReturn: b.mutation<any, { route: 'salereturns' | 'purchasereturns' | 'productreturns'; body: any }>({
			query: ({ route, body }) => ({ url: route, method: 'POST', body }),
		}),
		saveExchange: b.mutation<any, any>({
			query: body => ({ url: 'saleexchanges', method: 'POST', body }),
		}),
	}),
});
export const { useFindSlipMutation, useCustomerSaleSlipsMutation, useSaveReturnMutation, useSaveExchangeMutation } = kitApi as any;

export const HEAD_CSS = {
	'& th': { color: 'fg.muted', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', whiteSpace: 'nowrap', py: 2, h: '36px', borderBottomWidth: 0 },
};

export const useCurrency = () => {
	const { data } = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	return data?.doc?.[0]?.currency || '৳';
};

export const Label: FC<{ children: any }> = ({ children }) => (
	<Text
		fontSize='xs'
		color='fg.muted'
		mb={1}>
		{children}
	</Text>
);

export const SumRow: FC<{ label: string; children: any; strong?: boolean }> = ({ label, children, strong }) => (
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

export const NumBox: FC<{ value: number | ''; onChange: (v: number | '') => void; label: string; w?: string; disabled?: boolean; invalid?: boolean }> = ({
	value,
	onChange,
	label,
	w = '180px',
	disabled,
	invalid,
}) => (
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
		disabled={disabled}
		borderColor={invalid ? 'red.500' : undefined}
		value={value}
		onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))}
	/>
);

/** A read-only figure in a box, as DiziCashier greys its worked-out totals. */
export const ShowBox: FC<{ children: any; w?: string }> = ({ children, w = '180px' }) => (
	<Box
		w={w}
		h='32px'
		px={3}
		rounded='l2'
		bg='bg.muted'
		display='flex'
		alignItems='center'
		justifyContent='flex-end'
		fontSize='sm'
		fontVariantNumeric='tabular-nums'>
		{children}
	</Box>
);

/** One line of a slip as return-prep sends it, and the quantity typed against it. */
export type PrepLine = { key: string; name: string; qty: number; availableQty: number; unitPrice: number; unitVat: number; discountShare: number; item?: string; variantId?: string };
export type Pick = { key: string; qty: number | ''; slip?: string };

export const keyOfLine = (l: any, sale = true) => String(l[sale ? 'saleItemKey' : 'purchaseItemKey'] ?? l.key);
export const prepLines = (prep: any, sale = true): PrepLine[] =>
	((prep?.items || []) as any[]).map(l => ({
		key: keyOfLine(l, sale),
		name: l.productName && l.variantName ? `${l.productName} — ${l.variantName}` : l.productName || l.name,
		qty: num(l.qty),
		availableQty: num(l.availableQty),
		unitPrice: num(l.unitPrice),
		unitVat: num(l.unitVat),
		discountShare: num(l.discountShare),
		item: l.item ? String(l.item?._id || l.item) : undefined,
		variantId: l.variantId ? String(l.variantId) : undefined,
	}));

/** The totals of the picked lines, as the backend will save them. */
export const returnTotals = (rows: { line?: PrepLine; qty: number | '' }[], roundUp: number | '') => {
	let grand = 0;
	let revert = 0;
	let tax = 0;
	for (const { line, qty } of rows) {
		if (!line || num(qty) <= 0) continue;
		grand += round2(line.unitPrice * num(qty));
		revert += line.qty > 0 ? round2((line.discountShare / line.qty) * num(qty)) : 0;
		tax += round2(line.unitVat * num(qty));
	}
	grand = round2(grand);
	revert = round2(revert);
	tax = round2(tax);
	return { grand, revert, tax, total: round2(grand - revert + tax - num(roundUp)) };
};

/**
 * DiziCashier's "lines to return" table: each row picks one of the slip's lines, the quantity returned is typed, and
 * the quantity still returnable, the unit price and the sub total are shown. "+Add" adds a row, the bin drops one.
 * With `slips` (Return customer product) each row also picks the sale slip the product came from.
 */
export const ReturnTable: FC<{
	lines: PrepLine[];
	picks: Pick[];
	setPicks: (p: Pick[]) => void;
	currency: string;
	slips?: { value: string; label: string; lines: PrepLine[] }[];
}> = ({ lines, picks, setPicks, currency, slips }) => {
	const linesOf = (p: Pick) => (slips ? slips.find(s => s.value === p.slip)?.lines || [] : lines);
	const lineOf = (p: Pick) => linesOf(p).find(l => l.key === p.key);
	const set = (i: number, patch: Partial<Pick>) => setPicks(picks.map((p, j) => (j === i ? { ...p, ...patch } : p)));
	// Product names across the customer's slips (Return customer product picks the product first, then its slip).
	const productNames = slips ? [...new Set(slips.flatMap(s => s.lines.filter(l => l.availableQty > 0).map(l => l.name)))] : [];
	const [nameOf, setNameOf] = [
		(p: Pick) => (slips ? (p as any).name || lineOf(p)?.name || '' : ''),
		(i: number, name: string) => {
			const withIt = (slips || []).filter(s => s.lines.some(l => l.name === name && l.availableQty > 0));
			const slip = withIt.length === 1 ? withIt[0] : undefined;
			const line = slip?.lines.find(l => l.name === name && l.availableQty > 0);
			setPicks(picks.map((p, j) => (j === i ? ({ ...p, name, slip: slip?.value, key: line?.key || '', qty: '' } as any) : p)));
		},
	];

	return (
		<Box>
			<Box overflowX='auto'>
				<Table.Root size='sm'>
					<Table.Header>
						<Table.Row
							bg='bg.muted'
							css={HEAD_CSS}>
							<Table.ColumnHeader minW='240px'>Product</Table.ColumnHeader>
							{slips && <Table.ColumnHeader minW='170px'>Sales Slip No</Table.ColumnHeader>}
							<Table.ColumnHeader
								textAlign='right'
								w='150px'>
								Returned Quantity
							</Table.ColumnHeader>
							<Table.ColumnHeader
								textAlign='right'
								w='170px'>
								Available Quantity to Return
							</Table.ColumnHeader>
							<Table.ColumnHeader
								textAlign='right'
								w='150px'>
								Price Per Unit ({currency})
							</Table.ColumnHeader>
							<Table.ColumnHeader
								textAlign='right'
								w='150px'>
								Sub Total ({currency})
							</Table.ColumnHeader>
							<Table.ColumnHeader w='48px' />
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{picks.map((p, i) => {
							const line = lineOf(p);
							const over = !!line && num(p.qty) > line.availableQty;
							const slipChoices = slips ? slips.filter(s => s.lines.some(l => l.name === nameOf(p) && l.availableQty > 0)) : [];
							return (
								<Table.Row key={i}>
									<Table.Cell>
										{slips ? (
											<Dropdown
												size='sm'
												value={nameOf(p)}
												onChange={(v: string) => setNameOf(i, v)}
												placeholder='Search Product'
												items={productNames.map(n => ({ value: n, label: n }))}
											/>
										) : (
											<Dropdown
												size='sm'
												value={p.key}
												onChange={(v: string) => set(i, { key: v, qty: '' })}
												placeholder='Item'
												items={lines.map(l => ({ value: l.key, label: l.name }))}
											/>
										)}
									</Table.Cell>
									{slips && (
										<Table.Cell>
											<Dropdown
												size='sm'
												value={p.slip || ''}
												onChange={(v: string) => {
													const l = slips.find(s => s.value === v)?.lines.find(x => x.name === nameOf(p));
													set(i, { slip: v, key: l?.key || '', qty: '' });
												}}
												placeholder='Sales'
												items={slipChoices.map(s => ({ value: s.value, label: s.label }))}
											/>
										</Table.Cell>
									)}
									<Table.Cell>
										<Flex justify='flex-end'>
											<NumBox
												w='110px'
												label={`Returned quantity of ${line?.name || 'line'}`}
												disabled={!line || !line.availableQty}
												invalid={over}
												value={p.qty}
												onChange={v => set(i, { qty: v })}
											/>
										</Flex>
									</Table.Cell>
									<Table.Cell>
										<Flex justify='flex-end'>
											<ShowBox w='110px'>{line ? line.availableQty : ''}</ShowBox>
										</Flex>
									</Table.Cell>
									<Table.Cell>
										<Flex justify='flex-end'>
											<ShowBox w='120px'>{line ? money(line.unitPrice) : ''}</ShowBox>
										</Flex>
									</Table.Cell>
									<Table.Cell>
										<Flex justify='flex-end'>
											<ShowBox w='120px'>{line && num(p.qty) > 0 ? money(round2(line.unitPrice * num(p.qty))) : ''}</ShowBox>
										</Flex>
									</Table.Cell>
									<Table.Cell textAlign='right'>
										<IconButton
											aria-label='Remove line'
											size='xs'
											variant='ghost'
											colorPalette='red'
											disabled={picks.length === 1 && !p.key}
											onClick={() => setPicks(picks.length === 1 ? [{ key: '', qty: '' }] : picks.filter((_, j) => j !== i))}>
											<Trash2 size={14} />
										</IconButton>
									</Table.Cell>
								</Table.Row>
							);
						})}
					</Table.Body>
				</Table.Root>
			</Box>
			<Flex
				justify='flex-end'
				mt={2}>
				<Button
					size='xs'
					onClick={() => setPicks([...picks, { key: '', qty: '' }])}>
					<Plus size={12} /> Add
				</Button>
			</Flex>
		</Box>
	);
};

/** The picks that would be saved: a line chosen and a quantity above zero. */
export const chosen = (picks: Pick[], lineOf: (p: Pick) => PrepLine | undefined) =>
	picks.map(p => ({ pick: p, line: lineOf(p), qty: p.qty })).filter(r => r.line && num(r.qty) > 0) as { pick: Pick; line: PrepLine; qty: number }[];
