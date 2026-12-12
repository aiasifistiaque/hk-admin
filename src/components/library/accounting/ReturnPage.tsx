'use client';

import { FC, useEffect, useState } from 'react';
import { Box, Button, Flex, Grid, Input, Text, Textarea } from '@chakra-ui/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import { useGetDepositAccountsQuery } from '../store/services/paymentsApi';
import { money, num } from './productTools';
import { Label, NumBox, Pick, ReturnTable, ShowBox, SumRow, chosen, prepLines, returnTotals, useCurrency, useFindSlipMutation, useSaveReturnMutation } from './returnKit';

/**
 * Return sold product / Purchase Return (HK-21), in DiziCashier's layout: type the slip no and press Go; then Date,
 * Customer and Sales Slip No across the top, "Return All", the lines to return (Product, Returned Quantity, Available
 * Quantity to Return, Price Per Unit, Sub Total) with +Add, the worked-out totals on the left (Discount Revert, Return
 * Grand Total, Return Tax Amount, Round-Up Discount, Returned Amount inc. Tax, Sales Paid Amount, Net Payable), the
 * Payments box with the account it is paid from on the right, Note, Save / Cancel.
 * Backend: GET /sales/:id/return-prep (purchases/:id/return-prep) and POST /salereturns (purchasereturns).
 */
const ReturnPage: FC<{ mode: 'sale' | 'purchase' }> = ({ mode }) => {
	const sale = mode === 'sale';
	const router = useRouter();
	const params = useSearchParams();
	const currency = useCurrency();
	const [slip, setSlip] = useState(params.get(sale ? 'sale' : 'purchase') || params.get('invoice') || '');
	const [prep, setPrep] = useState<any>(null);
	const [picks, setPicks] = useState<Pick[]>([{ key: '', qty: '' }]);
	const [roundUp, setRoundUp] = useState<number | ''>('');
	const [account, setAccount] = useState('');
	const [note, setNote] = useState('');
	const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
	const [find, finding] = useFindSlipMutation();
	const [save, saving] = useSaveReturnMutation();
	const accounts = useGetDepositAccountsQuery(undefined).data || [];
	const list = sale ? '/salereturns' : '/purchasereturns';
	const trader = sale ? 'Customer' : 'Supplier';

	const go = async (invoice = slip) => {
		if (!invoice.trim()) return;
		const res: any = await find({ route: sale ? 'sales' : 'purchases', invoice: invoice.trim() });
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

	const lines = prepLines(prep, sale);
	const lineOf = (p: Pick) => lines.find(l => l.key === p.key);
	const rows = chosen(picks, lineOf);
	const over = rows.some(r => r.qty > r.line.availableQty);
	const t = returnTotals(rows, roundUp);
	const paid = num(prep?.paidAmount);
	// What is paid back: the return first clears what the slip still owes, the rest goes back to the customer.
	const netPayable = Math.max(0, t.total - num(prep?.dueAmount));

	const returnAll = () => {
		const open = lines.filter(l => l.availableQty > 0).map(l => ({ key: l.key, qty: l.availableQty as number | '' }));
		setPicks(open.length ? open : [{ key: '', qty: '' }]);
	};

	const submit = async () => {
		if (!prep || !rows.length || over) return;
		const body: any = {
			[sale ? 'sale' : 'purchase']: prep._id,
			[sale ? 'customer' : 'supplier']: (sale ? prep.customer : prep.supplier)?._id,
			items: rows.map(r => ({ [sale ? 'saleItemKey' : 'purchaseItemKey']: r.line.key, qty: r.qty })),
			roundingDiscount: num(roundUp) || undefined,
			account: account || undefined,
			returnDate: date,
			note,
		};
		const res: any = await save({ route: sale ? 'salereturns' : 'purchasereturns', body });
		if (res.error) {
			toaster.create({ title: 'Return not saved', description: res.error?.data?.message, type: 'error' });
			return;
		}
		toaster.create({ title: 'Return saved', type: 'success' });
		router.push(list);
	};

	const who = sale ? prep?.customer : prep?.supplier;

	return (
		<Layout
			title={sale ? 'Create New Sales Return' : 'Create New Purchase Return'}
			path={sale ? 'salereturns/new' : 'purchasereturns/new'}>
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
							<Label>{sale ? 'Sales Slip No' : 'Purchase Slip No'}</Label>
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
								<Label>{trader}</Label>
								<ShowBox w='full'>
									<Text
										w='full'
										textAlign='left'>
										{who?.name || 'Walk-in'}
									</Text>
								</ShowBox>
							</Box>
							<Box>
								<Label>{sale ? 'Sales Slip No' : 'Purchase Slip No'}</Label>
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

						<Box>
							<Flex
								justify='flex-end'
								mb={2}>
								<Button
									size='sm'
									onClick={returnAll}>
									Return All
								</Button>
							</Flex>
							<ReturnTable
								lines={lines}
								picks={picks}
								setPicks={setPicks}
								currency={currency}
							/>
						</Box>

						<Grid
							templateColumns={{ base: '1fr', lg: '1fr 1fr' }}
							gap={8}
							alignItems='start'>
							<Flex
								direction='column'
								gap={1}
								maxW='460px'>
								<SumRow label='Discount Revert'>
									<Flex justify='flex-end'>
										<ShowBox>{money(t.revert)}</ShowBox>
									</Flex>
								</SumRow>
								<SumRow label={`Return Grand Total (${currency})`}>
									<Flex justify='flex-end'>
										<ShowBox>{money(t.grand)}</ShowBox>
									</Flex>
								</SumRow>
								<SumRow label={`Return Tax Amount (${currency})`}>
									<Flex justify='flex-end'>
										<ShowBox>{money(t.tax)}</ShowBox>
									</Flex>
								</SumRow>
								<SumRow label={`Round-Up Discount (${currency})`}>
									<NumBox
										label='Round-up discount'
										value={roundUp}
										onChange={setRoundUp}
									/>
								</SumRow>
								<SumRow label={`Returned Amount inc. Tax (${currency})`}>
									<Flex justify='flex-end'>
										<ShowBox>{money(t.total)}</ShowBox>
									</Flex>
								</SumRow>
								<SumRow label={`${sale ? 'Sales' : 'Purchase'} Paid Amount (${currency})`}>
									<Flex justify='flex-end'>
										<ShowBox>{money(paid)}</ShowBox>
									</Flex>
								</SumRow>
								<SumRow
									label={`${sale ? 'Net Payable' : 'Net Receivable'} (${currency})`}
									strong>
									<Flex justify='flex-end'>
										<ShowBox>{money(netPayable)}</ShowBox>
									</Flex>
								</SumRow>
							</Flex>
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
									<Text
										fontSize='sm'
										color='fg.muted'
										minW='110px'>
										{sale ? 'Payable Account' : 'Receivable Account'}
									</Text>
									<Box flex='1'>
										<Dropdown
											size='sm'
											value={account}
											onChange={setAccount}
											placeholder={sale ? 'Payable Account' : 'Receivable Account'}
											items={accounts.map((a: any) => ({ value: String(a._id), label: a.name }))}
										/>
									</Box>
									<ShowBox w='120px'>{money(netPayable)}</ShowBox>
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
							borderTopWidth='1px'
							pt={4}>
							<Button
								size='sm'
								disabled={!rows.length || over}
								loading={saving.isLoading}
								onClick={submit}>
								Save
							</Button>
							<Button
								size='sm'
								variant='outline'
								colorPalette='red'
								onClick={() => router.push(list)}>
								Cancel
							</Button>
						</Flex>
					</>
				)}
			</Flex>
		</Layout>
	);
};

export default ReturnPage;
