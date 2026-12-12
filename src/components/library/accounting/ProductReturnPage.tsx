'use client';

import { FC, useState } from 'react';
import { Box, Button, Flex, Grid, Input, Text, Textarea } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/library';
import VDataMenu from '@/components/library/utils/inputs/VDataMenu.new';
import { toaster } from '@/components/ui/toaster';
import { money, num } from './productTools';
import { Label, NumBox, Pick, PrepLine, ReturnTable, ShowBox, SumRow, chosen, prepLines, returnTotals, useCurrency, useCustomerSaleSlipsMutation, useSaveReturnMutation } from './returnKit';

/**
 * Return customer product (HK-21), in DiziCashier's layout: Date and the customer searched; then each row picks a
 * product the customer bought and the sale slip it came from (Product, Sales Slip No, Returned Quantity, Available
 * Quantity to Return, Price Per Unit, Sub Total) with +Add; the totals (Discount Revert, Return Grand Total, Return Tax
 * Amount, Round-Up Discount, Returned Amount inc. Tax), Note, Save / Cancel.
 * Backend: GET /sales/customer/:id/invoices + /sales/:id/return-prep, and one POST /productreturns per slip.
 */
const ProductReturnPage: FC = () => {
	const router = useRouter();
	const currency = useCurrency();
	const [customer, setCustomer] = useState<any>(null);
	const [slips, setSlips] = useState<{ value: string; label: string; lines: PrepLine[]; prep: any }[]>([]);
	const [picks, setPicks] = useState<Pick[]>([{ key: '', qty: '' }]);
	const [roundUp, setRoundUp] = useState<number | ''>('');
	const [note, setNote] = useState('');
	const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
	const [loadSlips, loading] = useCustomerSaleSlipsMutation();
	const [save] = useSaveReturnMutation();
	const [saving, setSaving] = useState(false);

	const pickCustomer = async (c: any) => {
		setCustomer(c);
		setPicks([{ key: '', qty: '' }]);
		setSlips([]);
		if (!c?._id) return;
		const res: any = await loadSlips(c._id);
		if (res.error) {
			toaster.create({ title: 'Could not load this customer’s sales', type: 'error' });
			return;
		}
		setSlips((res.data || []).map((p: any) => ({ value: String(p._id), label: p.invoice, lines: prepLines(p, true), prep: p })));
	};

	const lineOf = (p: Pick) => slips.find(s => s.value === p.slip)?.lines.find(l => l.key === p.key);
	const rows = chosen(picks, lineOf);
	const over = rows.some(r => r.qty > r.line.availableQty);
	const t = returnTotals(rows, roundUp);

	const submit = async () => {
		if (!rows.length || over) return;
		setSaving(true);
		// The round-up discount goes on the first slip's return; each slip is its own return, as the books need.
		const bySlip = new Map<string, typeof rows>();
		rows.forEach(r => bySlip.set(r.pick.slip!, [...(bySlip.get(r.pick.slip!) || []), r]));
		let first = true;
		const failed: string[] = [];
		for (const [slip, list] of bySlip) {
			const res: any = await save({
				route: 'productreturns',
				body: {
					sale: slip,
					customer: customer?._id,
					items: list.map(r => ({ saleItemKey: r.line.key, qty: r.qty })),
					roundingDiscount: first ? num(roundUp) || undefined : undefined,
					returnDate: date,
					note,
				},
			});
			first = false;
			if (res.error) failed.push(`${slips.find(s => s.value === slip)?.label}: ${res.error?.data?.message || 'not saved'}`);
		}
		setSaving(false);
		if (failed.length) {
			toaster.create({ title: 'Some returns were not saved', description: failed.join('\n'), type: 'error' });
			return;
		}
		toaster.create({ title: bySlip.size > 1 ? `${bySlip.size} returns saved` : 'Return saved', type: 'success' });
		router.push('/productreturns');
	};

	return (
		<Layout
			title='Create New Sales Return'
			path='productreturns/new'>
			<Flex
				direction='column'
				gap={6}
				pb={10}>
				<Grid
					templateColumns={{ base: '1fr', md: '200px 1fr' }}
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
					<Box maxW='480px'>
						<Label>Customer</Label>
						<VDataMenu
							label=''
							name='customer'
							model='customers'
							type='object'
							value={customer?._id}
							item={{}}
							formData={{}}
							placeholder='Search Customer'
							onChange={(e: any) => pickCustomer(e?.target?.value?._id ? e.target.value : null)}
						/>
					</Box>
				</Grid>

				{customer && (
					<Box>
						{loading.isLoading ? (
							<Text
								fontSize='sm'
								color='fg.muted'>
								Loading {customer.name}’s sales…
							</Text>
						) : !slips.length ? (
							<Text
								fontSize='sm'
								color='fg.muted'>
								{customer.name} has nothing left to return.
							</Text>
						) : (
							<ReturnTable
								lines={[]}
								slips={slips}
								picks={picks}
								setPicks={setPicks}
								currency={currency}
							/>
						)}
					</Box>
				)}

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
					<SumRow
						label={`Returned Amount inc. Tax (${currency})`}
						strong>
						<Flex justify='flex-end'>
							<ShowBox>{money(t.total)}</ShowBox>
						</Flex>
					</SumRow>
				</Flex>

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
						loading={saving}
						onClick={submit}>
						Save
					</Button>
					<Button
						size='sm'
						variant='outline'
						colorPalette='red'
						onClick={() => router.push('/productreturns')}>
						Cancel
					</Button>
				</Flex>
			</Flex>
		</Layout>
	);
};

export default ProductReturnPage;
