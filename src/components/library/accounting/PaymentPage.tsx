'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Badge, Box, Button, Checkbox, Flex, Grid, Input, Table, Text, Textarea } from '@chakra-ui/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { useGetByIdQuery } from '@/components/library/store';
import VDataMenu from '@/components/library/utils/inputs/VDataMenu.new';
import { toaster } from '@/components/ui/toaster';
import { useGetDepositAccountsQuery, useGetOpenDocsQuery, useSavePaymentMutation } from '../store/services/paymentsApi';
import { fetchPdf } from './pdf';
import { money, num, round2 } from './productTools';

/**
 * Receive Payment (customer) and Give Payment (supplier), DiziCashier's pages (HK-19): pick the trader, tick the
 * sales / purchases to settle (a tick fills the amount with that document's due; the amount stays editable and is spread
 * oldest first), say which account the money goes into / comes out of, then Save or Save & Print.
 * Nothing ticked = money on account (an advance). The same page opens from a sale's or purchase's row menu with the
 * trader and document already picked (`?customer=&sale=` / `?supplier=&purchase=`).
 */

const METHODS = [
	{ value: 'cash', label: 'Cash' },
	{ value: 'bank', label: 'Bank' },
	{ value: 'mfs', label: 'Mobile Banking' },
	{ value: 'card', label: 'Card' },
	{ value: 'check', label: 'Cheque' },
];
/** The kind of account each method goes through: card and cheque money lands in a bank account. */
const METHOD_GROUP: Record<string, string> = { cash: 'cash', bank: 'bank', mfs: 'mobile_bank', card: 'bank', check: 'bank' };

const today = () => {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dmy = (v?: string) => {
	if (!v) return '';
	const d = new Date(v);
	return Number.isNaN(d.getTime()) ? '' : `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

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

const PaymentPage: FC<{ mode: 'receive' | 'give' }> = ({ mode }) => {
	const give = mode === 'give';
	const kind = give ? 'supplier' : 'customer';
	const word = give ? 'Supplier' : 'Customer';
	const docWord = give ? 'purchases' : 'sales';
	const route = give ? 'suppliers' : 'customers';
	const router = useRouter();
	const params = useSearchParams();
	const presetTrader = params.get(kind) || '';
	const presetDoc = params.get(give ? 'purchase' : 'sale') || '';

	const [date, setDate] = useState(today());
	const [traderId, setTraderId] = useState(presetTrader);
	const [trader, setTrader] = useState<any>(null);
	const [account, setAccount] = useState('');
	const [method, setMethod] = useState('');
	const [amount, setAmount] = useState<number | ''>('');
	const [amountTouched, setAmountTouched] = useState(false);
	const [note, setNote] = useState('');
	const [ticked, setTicked] = useState<Record<string, boolean>>({});
	const [saving, setSaving] = useState<'' | 'save' | 'print'>('');

	// A trader named in the address is loaded to show their contact and balance.
	const preset = useGetByIdQuery({ path: route, id: presetTrader }, { skip: !presetTrader }) as any;
	useEffect(() => {
		if (preset.data?._id && !trader) setTrader(preset.data);
	}, [preset.data, trader]);

	const open = useGetOpenDocsQuery({ kind, id: traderId }, { skip: !traderId });
	const docs = useMemo(() => open.data?.docs || [], [open.data]);
	const accounts = useGetDepositAccountsQuery();
	const [save] = useSavePaymentMutation();

	// A new trader clears the ticks; the preset document starts ticked once the list arrives.
	useEffect(() => {
		setTicked({});
		setAmountTouched(false);
		setAmount('');
	}, [traderId]);
	useEffect(() => {
		if (presetDoc && docs.some(d => d._id === presetDoc) && !Object.keys(ticked).length) setTicked({ [presetDoc]: true });
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [docs, presetDoc]);

	const tickedDue = useMemo(() => round2(docs.filter(d => ticked[d._id]).reduce((s, d) => s + d.due, 0)), [docs, ticked]);
	// A tick fills the amount with what is due on the ticked documents, until the amount has been typed by hand.
	useEffect(() => {
		if (!amountTouched) setAmount(tickedDue > 0 ? tickedDue : '');
	}, [tickedDue, amountTouched]);

	const paying = num(amount);
	// The amount spread over the ticked documents, oldest first; what is left over stays on account as an advance.
	const allocations = useMemo(() => {
		let left = paying;
		const out: Record<string, number> = {};
		docs
			.filter(d => ticked[d._id])
			.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
			.forEach(d => {
				const take = round2(Math.max(0, Math.min(left, d.due)));
				if (take > 0) out[d._id] = take;
				left = round2(left - take);
			});
		return { byDoc: out, advance: round2(Math.max(0, paying - Object.values(out).reduce((s, v) => s + v, 0))) };
	}, [docs, ticked, paying]);

	// Only the active accounts of the chosen method (the server already leaves out merged / inactive ones).
	const methodAccounts = method ? (accounts.data || []).filter(a => a.group === METHOD_GROUP[method]) : [];
	const accountItems = methodAccounts.map(a => ({ value: String(a._id), label: a.name }));
	const onMethod = (m: string) => {
		setMethod(m);
		const list = (accounts.data || []).filter(a => a.group === METHOD_GROUP[m]);
		setAccount(list.length === 1 ? String(list[0]._id) : '');
	};
	// The accounts may arrive after a method was picked.
	useEffect(() => {
		if (method && !account && methodAccounts.length === 1) setAccount(String(methodAccounts[0]._id));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [accounts.data]);

	const allTicked = docs.length > 0 && docs.every(d => ticked[d._id]);
	const balance = open.data?.balance !== undefined ? num(open.data.balance) : num(trader?.balance);

	const submit = async (then: 'save' | 'print') => {
		if (!traderId) return toaster.create({ title: `Pick a ${word.toLowerCase()} first`, type: 'error' });
		if (!method) return toaster.create({ title: 'Pick the payment method first', type: 'error' });
		if (!account) return toaster.create({ title: `Pick the account the money ${give ? 'comes out of' : 'goes into'}`, type: 'error' });
		if (!(paying > 0)) return toaster.create({ title: 'Enter an amount', type: 'error' });
		const tab = then === 'print' ? window.open('', '_blank') : null;
		setSaving(then);
		const res: any = await save({
			kind: mode,
			body: {
				date,
				[kind]: traderId,
				account,
				method,
				amount: paying,
				note: note.trim() || undefined,
				allocations: Object.entries(allocations.byDoc).map(([id, amt]) => ({ [give ? 'purchase' : 'sale']: id, amount: amt })),
			} as any,
		});
		setSaving('');
		if (res?.error) {
			tab?.close();
			const status = res.error?.status;
			toaster.create({
				title: 'Payment not saved',
				description: status === 404 ? 'This server does not have the payment route yet (backend HK-12).' : res.error?.data?.message || 'Try again.',
				type: 'error',
			});
			return;
		}
		toaster.create({ title: give ? 'Payment given' : 'Payment received', type: 'success' });
		if (tab) {
			const id = res.data?.receipt?._id;
			try {
				if (!id) throw new Error('The saved payment has no id to print.');
				tab.location.href = await fetchPdf('receipt', String(id), { size: 'a4' });
			} catch (e: any) {
				tab.close();
				toaster.create({ title: 'Saved, but the receipt could not be made', description: e?.message, type: 'error' });
			}
		}
		router.push(give ? '/supplierpayments' : '/customerpayments');
	};

	return (
		<Layout
			title={give ? 'Give Payment' : 'Receive Payment'}
			path={give ? 'supplierpayments/new' : 'customerpayments/new'}>
			<Flex
				direction='column'
				gap={6}
				pb={10}>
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
							<VDataMenu
								key={presetTrader || 'trader'}
								label=''
								name={kind}
								model={route}
								type='object'
								value={traderId || undefined}
								item={{}}
								formData={{}}
								placeholder={`Search ${word}`}
								onChange={(e: any) => {
									const t = e?.target?.value;
									setTrader(t?._id ? t : null);
									setTraderId(t?._id ? String(t._id) : '');
								}}
							/>
						</Box>
						<Grid
							templateColumns='110px 1fr'
							rowGap={1.5}
							fontSize='sm'>
							<Text color='fg.muted'>{word}:</Text>
							<Text fontWeight={600}>{trader?.name || ''}</Text>
							<Text color='fg.muted'>Contact No:</Text>
							<Text fontWeight={600}>{trader?.phone || ''}</Text>
							<Text color='fg.muted'>Address:</Text>
							<Text>{trader?.addresses?.[0]?.address || trader?.address || ''}</Text>
							{trader && (open.data?.balance !== undefined || trader.balance !== undefined) && (
								<>
									<Text color='fg.muted'>Balance:</Text>
									<Text
										fontVariantNumeric='tabular-nums'
										fontWeight={600}
										color={balance === 0 ? 'fg' : balance > 0 ? (give ? 'fg.success' : 'red.500') : give ? 'red.500' : 'fg.success'}>
										{money(Math.abs(balance))} {balance === 0 ? '' : balance > 0 ? (give ? 'advance' : 'due') : give ? 'due' : 'advance'}
									</Text>
								</>
							)}
						</Grid>
					</Flex>
					<Flex
						direction='column'
						gap={4}>
						<Box maxW='360px'>
							<Label required>Method</Label>
							<Dropdown
								size='sm'
								value={method}
								onChange={onMethod}
								placeholder='Select method'
								items={METHODS}
							/>
						</Box>
						<Box maxW='360px'>
							<Label required>{give ? 'Pay from' : 'Deposit to'}</Label>
							<Dropdown
								size='sm'
								value={account}
								onChange={setAccount}
								disabled={!method}
								placeholder={!method ? 'Select method first' : accountItems.length ? 'Account' : 'No active account for this method'}
								items={accountItems}
							/>
						</Box>
						<Box maxW='360px'>
							<Label required>Amount</Label>
							<Input
								size='sm'
								type='number'
								min={0}
								step='any'
								textAlign='right'
								fontVariantNumeric='tabular-nums'
								placeholder='0'
								aria-label='Amount'
								value={amount}
								onChange={e => {
									setAmountTouched(true);
									setAmount(e.target.value === '' ? '' : Number(e.target.value));
								}}
							/>
						</Box>
					</Flex>
				</Grid>

				<Box>
					<Flex
						align='center'
						justify='space-between'
						mb={2}
						wrap='wrap'
						gap={2}>
						<Text fontWeight={600}>{give ? 'Unpaid purchases' : 'Unpaid sales'}</Text>
						{traderId && (
							<Text
								fontSize='xs'
								color='fg.muted'>
								{docs.length} with something to {give ? 'pay' : 'collect'}
							</Text>
						)}
					</Flex>
					<Box
						borderWidth='1px'
						borderColor='border'
						rounded='md'
						overflowX='auto'>
						<Table.Root
							size='sm'
							minW='560px'>
							<Table.Header>
								<Table.Row>
									<Table.ColumnHeader w='44px'>
										<Checkbox.Root
											size='sm'
											checked={allTicked}
											disabled={!docs.length}
											onCheckedChange={e => setTicked(e.checked ? Object.fromEntries(docs.map(d => [d._id, true])) : {})}>
											<Checkbox.HiddenInput aria-label='Tick all' />
											<Checkbox.Control />
										</Checkbox.Root>
									</Table.ColumnHeader>
									<Table.ColumnHeader>Date</Table.ColumnHeader>
									<Table.ColumnHeader>Slip No</Table.ColumnHeader>
									<Table.ColumnHeader textAlign='end'>Total</Table.ColumnHeader>
									<Table.ColumnHeader textAlign='end'>{give ? 'Paid' : 'Received'}</Table.ColumnHeader>
									<Table.ColumnHeader textAlign='end'>Due</Table.ColumnHeader>
									<Table.ColumnHeader textAlign='end'>{give ? 'Paying now' : 'Receiving now'}</Table.ColumnHeader>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{docs.map(d => (
									<Table.Row
										key={d._id}
										bg={ticked[d._id] ? 'bg.muted' : undefined}>
										<Table.Cell>
											<Checkbox.Root
												size='sm'
												checked={!!ticked[d._id]}
												onCheckedChange={e => {
													setAmountTouched(false);
													setTicked(t => ({ ...t, [d._id]: !!e.checked }));
												}}>
												<Checkbox.HiddenInput aria-label={`Tick ${d.invoice}`} />
												<Checkbox.Control />
											</Checkbox.Root>
										</Table.Cell>
										<Table.Cell>{dmy(d.date)}</Table.Cell>
										<Table.Cell>{d.invoice}</Table.Cell>
										<Table.Cell
											textAlign='end'
											fontVariantNumeric='tabular-nums'>
											{money(d.total)}
										</Table.Cell>
										<Table.Cell
											textAlign='end'
											fontVariantNumeric='tabular-nums'>
											{money(d.paid)}
										</Table.Cell>
										<Table.Cell
											textAlign='end'
											fontVariantNumeric='tabular-nums'
											fontWeight={600}>
											{money(d.due)}
										</Table.Cell>
										<Table.Cell
											textAlign='end'
											fontVariantNumeric='tabular-nums'>
											{allocations.byDoc[d._id] ? money(allocations.byDoc[d._id]) : ''}
										</Table.Cell>
									</Table.Row>
								))}
								{!docs.length && (
									<Table.Row>
										<Table.Cell
											colSpan={7}
											textAlign='center'
											color='fg.muted'
											py={6}>
											{!traderId ? `Pick a ${word.toLowerCase()} to see what is unpaid.` : open.isFetching ? 'Loading…' : `Nothing unpaid. A payment taken now stays on account.`}
										</Table.Cell>
									</Table.Row>
								)}
							</Table.Body>
						</Table.Root>
					</Box>
					{open.data && !open.data.fromRoute && traderId && (
						<Text
							fontSize='xs'
							color='fg.muted'
							mt={1}>
							Opening balance and advance are not shown until the server&apos;s open-documents route is deployed.
						</Text>
					)}
					{open.data && (open.data.openingDue > 0 || open.data.advance > 0) && (
						<Flex
							gap={4}
							mt={2}
							fontSize='sm'>
							{open.data.openingDue > 0 && <Text>Opening balance due: <b>{money(open.data.openingDue)}</b></Text>}
							{open.data.advance > 0 && <Text>Advance on account: <b>{money(open.data.advance)}</b></Text>}
						</Flex>
					)}
				</Box>

				<Grid
					templateColumns={{ base: '1fr', md: '1fr 1fr' }}
					gap={5}>
					<Box>
						<Label>Note</Label>
						<Textarea
							size='sm'
							rows={3}
							value={note}
							onChange={e => setNote(e.target.value)}
						/>
					</Box>
					<Flex
						direction='column'
						gap={1}
						align={{ base: 'stretch', md: 'flex-end' }}
						fontSize='sm'>
						<Flex gap={6}>
							<Text color='fg.muted'>Settles {Object.keys(allocations.byDoc).length} {docWord}</Text>
							<Text fontVariantNumeric='tabular-nums'>{money(paying - allocations.advance)}</Text>
						</Flex>
						{allocations.advance > 0 && (
							<Flex gap={6}>
								<Text color='fg.muted'>Kept on account (advance)</Text>
								<Badge
									colorPalette='orange'
									fontVariantNumeric='tabular-nums'>
									{money(allocations.advance)}
								</Badge>
							</Flex>
						)}
						<Flex gap={6}>
							<Text fontWeight={600}>Total</Text>
							<Text
								fontWeight={600}
								fontVariantNumeric='tabular-nums'>
								{money(paying)}
							</Text>
						</Flex>
					</Flex>
				</Grid>

				<Flex
					gap={3}
					wrap='wrap'>
					<Button
						size='sm'
						loading={saving === 'save'}
						disabled={!!saving}
						onClick={() => submit('save')}>
						Save
					</Button>
					<Button
						size='sm'
						variant='outline'
						loading={saving === 'print'}
						disabled={!!saving}
						onClick={() => submit('print')}>
						Save &amp; Print
					</Button>
					<Button
						size='sm'
						variant='ghost'
						disabled={!!saving}
						onClick={() => router.push(give ? '/supplierpayments' : '/customerpayments')}>
						Cancel
					</Button>
				</Flex>
			</Flex>
		</Layout>
	);
};

export default PaymentPage;
