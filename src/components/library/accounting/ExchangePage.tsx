'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Box, Button, Flex, Grid, IconButton, Input, Table, Text, Textarea } from '@chakra-ui/react';
import { Plus, Trash2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { useGetAllQuery } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { useGetDepositAccountsQuery } from '../store/services/paymentsApi';
import type { AccLine } from '../store/services/accountingApi';
import LinePicker from './LinePicker';
import { idOf, money, num, rateMap, round2 } from './productTools';
import { HEAD_CSS, Label, NumBox, Pick, ReturnTable, ShowBox, SumRow, chosen, prepLines, returnTotals, useCurrency, useFindSlipMutation, useSaveExchangeMutation } from './returnKit';

/** One "New Sale Products" row: the stock row picked (an item or one variant of it), the quantity and price typed. */
type NewLine = { line: AccLine | null; qty: number | ''; price: number | ''; taxRate: number };
const blank = (): NewLine => ({ line: null, qty: '', price: '', taxRate: 0 });
const nameOf = (l: AccLine | null) => (!l ? '' : l.variantName ? `${l.name} — ${l.variantName}` : l.name);

/**
 * Exchange sold product (HK-21), in DiziCashier's layout: type the slip no and press Go; Date, Customer and Sales Slip
 * No; the lines coming back (as on Return sold product) with Return Grand Total, Returned Amount inc. Tax and the
 * slip's Due Amount; then "New Sale Products" (Product, Quantity, Price, Sub Total) with Grand Total, Tax Amount,
 * Discount (amount or %), Round-Up Discount and Total Amount; what the customer pays or gets back, Note, and
 * Save / Save & Print / Cancel. Backend: GET /sales/:id/return-prep, POST /saleexchanges (stock and books on save).
 */
const ExchangePage: FC = () => {
	const router = useRouter();
	const params = useSearchParams();
	const currency = useCurrency();
	const [slip, setSlip] = useState(params.get('sale') || params.get('invoice') || '');
	const [prep, setPrep] = useState<any>(null);
	const [picks, setPicks] = useState<Pick[]>([{ key: '', qty: '' }]);
	const [lines, setLines] = useState<NewLine[]>([blank()]);
	const [discount, setDiscount] = useState<number | ''>('');
	const [percent, setPercent] = useState(false);
	const [roundUp, setRoundUp] = useState<number | ''>('');
	const [account, setAccount] = useState('');
	const [paid, setPaid] = useState<number | ''>('');
	const [note, setNote] = useState('');
	const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
	const [find, finding] = useFindSlipMutation();
	const [save] = useSaveExchangeMutation();
	const [saving, setSaving] = useState<'' | 'save' | 'print'>('');
	const accounts = useGetDepositAccountsQuery(undefined).data || [];
	const taxes = useGetAllQuery({ path: 'taxes', limit: 1000 });
	const rates = useMemo(() => rateMap(taxes.data?.doc), [taxes.data]);

	const go = async (invoice = slip) => {
		if (!invoice.trim()) return;
		const res: any = await find({ route: 'sales', invoice: invoice.trim() });
		if (res.error) {
			setPrep(null);
			toaster.create({ title: res.error?.data?.message || 'Slip not found', type: 'error' });
			return;
		}
		setPrep(res.data);
		setPicks([{ key: '', qty: '' }]);
	};
	useEffect(() => {
		if (slip) go(slip);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const back = prepLines(prep, true);
	const lineOf = (p: Pick) => back.find(l => l.key === p.key);
	const rows = chosen(picks, lineOf);
	const over = rows.some(r => r.qty > r.line.availableQty);
	const r = returnTotals(rows, 0);

	const filled = lines.filter(l => l.line && num(l.qty) > 0);
	const grand = round2(filled.reduce((s, l) => s + num(l.qty) * num(l.price), 0));
	const tax = round2(filled.reduce((s, l) => s + (num(l.qty) * num(l.price) * l.taxRate) / 100, 0));
	const disc = round2(percent ? (grand * num(discount)) / 100 : num(discount));
	const total = round2(Math.max(0, grand + tax - disc - num(roundUp)));
	// Positive: the customer pays the difference; negative: they get it back.
	const diff = round2(total - r.total);

	const setLine = (i: number, patch: Partial<NewLine>) =>
		setLines(ls => {
			const next = ls.map((l, j) => (j === i ? { ...l, ...patch } : l));
			// DiziCashier grows a new row once the last one has a product.
			return next[next.length - 1].line ? [...next, blank()] : next;
		});
	const pick = (i: number, line: AccLine | null) => {
		const taxId = idOf(line?.saleTax);
		const rate = line?.saleTax && typeof line.saleTax === 'object' && line.saleTax.percentage != null ? num(line.saleTax.percentage) : rates.get(taxId) || 0;
		setLine(i, line ? { line, qty: lines[i].qty || 1, price: line.price, taxRate: rate } : blank());
	};

	const submit = async (print: boolean) => {
		if (!prep || (!rows.length && !filled.length) || over) return;
		setSaving(print ? 'print' : 'save');
		const pay = Math.min(num(paid), Math.abs(diff));
		const body = {
			sale: prep._id,
			saleInvoice: prep.invoice,
			customer: prep.customer?._id || undefined,
			warehouse: idOf(prep.warehouse) || undefined,
			returnItems: rows.map(x => ({ _id: x.line.item, name: x.line.name, qty: x.qty, unitPrice: x.line.unitPrice, totalPrice: round2(x.line.unitPrice * x.qty) })),
			exchangeItems: filled.map(l => ({
				_id: l.line!.stockId || undefined,
				item: l.line!.item,
				variant: l.line!.variantId || undefined,
				name: nameOf(l.line),
				qty: num(l.qty),
				unitPrice: num(l.price),
				totalPrice: round2(num(l.qty) * num(l.price)),
			})),
			returnTotal: r.total,
			exchangeTotal: total,
			amountPaid: diff > 0 ? pay : 0,
			amountRefunded: diff < 0 ? pay : 0,
			account: account || undefined,
			paymentMethod: pay > 0 ? 'cash' : 'none',
			status: 'completed',
			exchangeDate: date,
			note,
		};
		const res: any = await save(body);
		setSaving('');
		if (res.error) {
			toaster.create({ title: 'Exchange not saved', description: res.error?.data?.message, type: 'error' });
			return;
		}
		toaster.create({ title: 'Exchange saved', type: 'success' });
		const id = res.data?.doc?._id || res.data?._id;
		router.push(print && id ? `/saleexchanges/${id}` : '/saleexchanges');
	};

	return (
		<Layout
			title='Exchange sold product'
			path='saleexchanges/new'>
			<Flex
				direction='column'
				gap={6}
				pb={10}>
				{!prep ? (
					<Flex
						gap={3}
						align='flex-end'
						wrap='wrap'>
						<Box w={{ base: 'full', md: '240px' }}>
							<Label>Sales Slip No</Label>
							<Input
								size='sm'
								autoFocus
								value={slip}
								onChange={e => setSlip(e.target.value)}
								onKeyDown={e => e.key === 'Enter' && go()}
							/>
						</Box>
						<Button
							size='sm'
							loading={finding.isLoading}
							onClick={() => go()}>
							Go
						</Button>
					</Flex>
				) : (
					<>
						<Grid
							templateColumns={{ base: '1fr', md: '200px 1fr 1fr' }}
							gap={5}
							alignItems='end'>
							<Box>
								<Label>Date</Label>
								<Input
									size='sm'
									type='date'
									value={date}
									onChange={e => setDate(e.target.value)}
								/>
							</Box>
							<Box>
								<Label>Customer</Label>
								<ShowBox w='full'>
									<Text
										w='full'
										textAlign='left'>
										{prep.customer?.name || 'Walk-in'}
									</Text>
								</ShowBox>
							</Box>
							<Box>
								<Label>Sales Slip No</Label>
								<Flex
									gap={2}
									align='center'>
									<ShowBox w='full'>
										<Text
											w='full'
											textAlign='left'>
											{prep.invoice}
										</Text>
									</ShowBox>
									<Button
										size='sm'
										variant='ghost'
										onClick={() => setPrep(null)}>
										Change
									</Button>
								</Flex>
							</Box>
						</Grid>

						<ReturnTable
							lines={back}
							picks={picks}
							setPicks={setPicks}
							currency={currency}
						/>
						<Grid
							templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
							gap={5}>
							<Box>
								<Label>Return Grand Total ({currency})</Label>
								<ShowBox w='full'>{money(r.grand)}</ShowBox>
							</Box>
							<Box>
								<Label>Returned Amount inc. Tax ({currency})</Label>
								<ShowBox w='full'>{money(r.total)}</ShowBox>
							</Box>
							<Box>
								<Label>Due Amount ({currency})</Label>
								<ShowBox w='full'>{money(prep.dueAmount)}</ShowBox>
							</Box>
						</Grid>

						<Box>
							<Text
								fontWeight={600}
								mb={2}>
								New Sale Products
							</Text>
							<Box overflowX='auto'>
								<Table.Root size='sm'>
									<Table.Header>
										<Table.Row
											bg='bg.muted'
											css={HEAD_CSS}>
											<Table.ColumnHeader w='32px'>#</Table.ColumnHeader>
											<Table.ColumnHeader>Product</Table.ColumnHeader>
											<Table.ColumnHeader
												textAlign='right'
												w='130px'>
												Quantity
											</Table.ColumnHeader>
											<Table.ColumnHeader
												textAlign='right'
												w='150px'>
												Price ({currency})
											</Table.ColumnHeader>
											<Table.ColumnHeader
												textAlign='right'
												w='150px'>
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
													<LinePicker
														kind='sale'
														warehouse={idOf(prep.warehouse) || undefined}
														value={nameOf(l.line)}
														onPick={line => pick(i, line)}
														onClear={() => pick(i, null)}
													/>
												</Table.Cell>
												<Table.Cell>
													<Flex justify='flex-end'>
														<NumBox
															w='90px'
															label={`Quantity of ${nameOf(l.line) || 'line'}`}
															value={l.qty}
															onChange={v => setLine(i, { qty: v })}
														/>
													</Flex>
												</Table.Cell>
												<Table.Cell>
													<Flex justify='flex-end'>
														<NumBox
															w='120px'
															label={`Price of ${nameOf(l.line) || 'line'}`}
															value={l.price}
															onChange={v => setLine(i, { price: v })}
														/>
													</Flex>
												</Table.Cell>
												<Table.Cell
													textAlign='right'
													fontVariantNumeric='tabular-nums'>
													{l.line ? money(round2(num(l.qty) * num(l.price))) : ''}
												</Table.Cell>
												<Table.Cell textAlign='right'>
													<IconButton
														aria-label='Remove line'
														size='xs'
														variant='ghost'
														colorPalette='red'
														disabled={lines.length === 1 && !l.line}
														onClick={() => setLines(ls => (ls.length === 1 ? [blank()] : ls.filter((_, j) => j !== i)))}>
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
									onClick={() => setLines(ls => [...ls, blank()])}>
									<Plus size={12} /> Add Product
								</Button>
							</Flex>
						</Box>

						<Grid
							templateColumns={{ base: '1fr', lg: '1fr 1fr' }}
							gap={8}
							alignItems='start'>
							<Flex
								direction='column'
								gap={1}
								maxW='460px'>
								<SumRow label={`Grand Total (${currency})`}>{money(grand)}</SumRow>
								<SumRow label={`Tax Amount (${currency})`}>{money(tax)}</SumRow>
								<SumRow label={`Discount (${percent ? '%' : currency})`}>
									<Flex
										gap={1.5}
										justify='flex-end'>
										<NumBox
											w='124px'
											label='Discount'
											value={discount}
											onChange={setDiscount}
										/>
										<Button
											size='sm'
											variant='outline'
											w='50px'
											aria-label={percent ? 'Discount in percent; switch to amount' : 'Discount as an amount; switch to percent'}
											onClick={() => setPercent(p => !p)}>
											{percent ? '%' : currency}
										</Button>
									</Flex>
								</SumRow>
								<SumRow label={`Round-Up Discount (${currency})`}>
									<NumBox
										label='Round-up discount'
										value={roundUp}
										onChange={setRoundUp}
									/>
								</SumRow>
								<SumRow
									label={`Total Amount (${currency})`}
									strong>
									{money(total)}
								</SumRow>
								<SumRow
									label={diff >= 0 ? `Customer Pays (${currency})` : `Return to Customer (${currency})`}
									strong>
									{money(Math.abs(diff))}
								</SumRow>
							</Flex>
							{diff !== 0 && (
								<Box
									borderWidth='1px'
									rounded='md'
									p={4}
									maxW='480px'
									w='full'
									justifySelf={{ lg: 'end' }}>
									<Text
										fontWeight={600}
										mb={3}>
										Payments
									</Text>
									<Flex
										gap={3}
										align='center'
										wrap='wrap'>
										<Box flex='1'>
											<Dropdown
												size='sm'
												value={account}
												onChange={setAccount}
												placeholder={diff > 0 ? 'Received into' : 'Paid from'}
												items={accounts.map((a: any) => ({ value: String(a._id), label: a.name }))}
											/>
										</Box>
										<NumBox
											w='130px'
											label={diff > 0 ? 'Amount received' : 'Amount paid back'}
											value={paid}
											onChange={setPaid}
										/>
									</Flex>
									{diff > 0 && num(paid) < diff && (
										<Text
											fontSize='xs'
											color='fg.muted'
											mt={2}>
											{currency} {money(round2(diff - num(paid)))} goes on the customer’s due.
										</Text>
									)}
								</Box>
							)}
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
							borderTopWidth='1px'
							pt={4}>
							<Button
								size='sm'
								disabled={(!rows.length && !filled.length) || over}
								loading={saving === 'save'}
								onClick={() => submit(false)}>
								Save
							</Button>
							<Button
								size='sm'
								variant='outline'
								disabled={(!rows.length && !filled.length) || over}
								loading={saving === 'print'}
								onClick={() => submit(true)}>
								Save & Print
							</Button>
							<Button
								size='sm'
								variant='outline'
								colorPalette='red'
								onClick={() => router.push('/saleexchanges')}>
								Cancel
							</Button>
						</Flex>
					</>
				)}
			</Flex>
		</Layout>
	);
};

export default ExchangePage;
