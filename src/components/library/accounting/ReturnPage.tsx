'use client';

import { FC, useEffect, useState } from 'react';
import { Box, Button, Flex, Grid, Input, Table, Text, Textarea } from '@chakra-ui/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import mainApi from '../store/services/mainApi';
import { useGetDepositAccountsQuery } from '../store/services/paymentsApi';
import { dmy } from './orderUi';
import { money, num } from './productTools';

/**
 * Return sold product / Return purchased product (HK-21), as DiziCashier: type the slip no, press Go, the slip's
 * lines come with what can still be returned, tick the quantities, say why and how it is refunded, Save.
 * Backend: GET /sales/:id/return-prep (purchases/:id/return-prep) and POST /salereturns (purchasereturns).
 */

const api = mainApi.injectEndpoints({
	overrideExisting: true,
	endpoints: b => ({
		findSlip: b.mutation<any, { route: 'sales' | 'purchases'; invoice: string }>({
			async queryFn({ route, invoice }, _a, _e, baseQuery) {
				const found: any = await baseQuery({ url: route, params: { search: invoice, limit: 20 } });
				if (found.error) return { error: found.error };
				const hit = ((found.data?.doc || []) as any[]).find(d => String(d.invoice).toLowerCase() === invoice.toLowerCase());
				if (!hit) return { error: { status: 404, data: { message: `No slip ${invoice}` } } as any };
				const prep: any = await baseQuery({ url: `${route}/${hit._id}/return-prep` });
				return prep.error ? { error: prep.error } : { data: prep.data?.doc || prep.data };
			},
		}),
		saveReturn: b.mutation<any, { route: 'salereturns' | 'purchasereturns'; body: any }>({
			query: ({ route, body }) => ({ url: route, method: 'POST', body }),
		}),
	}),
});
const { useFindSlipMutation, useSaveReturnMutation } = api as any;

const REASONS = ['damaged', 'defective', 'wrong-item', 'not-as-described', 'change-of-mind', 'other'];
const CONDITIONS = ['unopened', 'opened', 'used', 'damaged'];
const REFUNDS = ['cash', 'original-payment', 'store-credit', 'bank-transfer'];
const words = (v: string) => v.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
const opts = (a: string[]) => a.map(v => ({ value: v, label: words(v) }));

const ReturnPage: FC<{ mode: 'sale' | 'purchase' }> = ({ mode }) => {
	const sale = mode === 'sale';
	const router = useRouter();
	const params = useSearchParams();
	const [slip, setSlip] = useState(params.get(sale ? 'sale' : 'purchase') || '');
	const [prep, setPrep] = useState<any>(null);
	const [qty, setQty] = useState<Record<string, string>>({});
	const [reason, setReason] = useState('other');
	const [condition, setCondition] = useState('unopened');
	const [refund, setRefund] = useState('cash');
	const [account, setAccount] = useState('');
	const [note, setNote] = useState('');
	const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
	const [find, finding] = useFindSlipMutation();
	const [save, saving] = useSaveReturnMutation();
	const accounts = useGetDepositAccountsQuery(undefined).data || [];
	const keyOf = (l: any) => l[sale ? 'saleItemKey' : 'purchaseItemKey'];

	const go = async (invoice = slip) => {
		if (!invoice.trim()) return;
		const res: any = await find({ route: sale ? 'sales' : 'purchases', invoice: invoice.trim() });
		if (res.error) {
			setPrep(null);
			toaster.create({ title: res.error?.data?.message || 'Slip not found', type: 'error' });
			return;
		}
		setPrep(res.data);
		setQty({});
	};
	useEffect(() => {
		if (slip) go(slip);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const lines: any[] = prep?.items || [];
	const picked = lines.filter(l => num(qty[keyOf(l)]) > 0);
	const total = picked.reduce((s, l) => s + num(qty[keyOf(l)]) * num(l.unitPrice), 0);
	const over = picked.some(l => num(qty[keyOf(l)]) > num(l.availableQty));

	const submit = async () => {
		if (!prep || !picked.length || over) return;
		const body: any = {
			[sale ? 'sale' : 'purchase']: prep._id,
			[sale ? 'customer' : 'supplier']: (sale ? prep.customer : prep.supplier)?._id,
			items: picked.map(l => ({ [sale ? 'saleItemKey' : 'purchaseItemKey']: keyOf(l), qty: num(qty[keyOf(l)]) })),
			reason,
			condition,
			refundMethod: refund,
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
		router.push(sale ? '/salereturns' : '/purchasereturns');
	};

	const field = (label: string, el: any) => (
		<Box>
			<Text fontSize='xs' color='fg.muted' mb={1}>
				{label}
			</Text>
			{el}
		</Box>
	);

	return (
		<Layout title={sale ? 'Return Sold Product' : 'Return Purchased Product'} path={sale ? 'salereturns/new' : 'purchasereturns/new'}>
			<Flex direction='column' gap={5} pb={10} maxW='1100px'>
				<Flex gap={2} align='flex-end' wrap='wrap'>
					<Box w={{ base: 'full', md: '280px' }}>
						{field(sale ? 'Sale slip no' : 'Purchase slip no', <Input size='sm' value={slip} onChange={e => setSlip(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} />)}
					</Box>
					<Button size='sm' loading={finding.isLoading} onClick={() => go()}>
						Go
					</Button>
				</Flex>

				{prep && (
					<>
						<Box borderWidth='1px' borderColor='border' rounded='md' p={4} fontSize='sm'>
							<Text fontWeight={600}>
								#{prep.invoice} · {(sale ? prep.customer : prep.supplier)?.name || 'Walk-in'}
							</Text>
							<Text color='fg.muted'>
								{dmy(prep.orderDate)} · Total {money(prep.total)} · Paid {money(prep.paidAmount)} · Due {money(prep.dueAmount)}
							</Text>
						</Box>
						<Box borderWidth='1px' borderColor='border' rounded='md' overflowX='auto'>
							<Table.Root size='sm' minW='560px'>
								<Table.Header>
									<Table.Row>
										<Table.ColumnHeader>Product</Table.ColumnHeader>
										<Table.ColumnHeader textAlign='end'>Price</Table.ColumnHeader>
										<Table.ColumnHeader textAlign='end'>Sold</Table.ColumnHeader>
										<Table.ColumnHeader textAlign='end'>Returnable</Table.ColumnHeader>
										<Table.ColumnHeader w='120px'>Return qty</Table.ColumnHeader>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{lines.map(l => {
										const bad = num(qty[keyOf(l)]) > num(l.availableQty);
										return (
											<Table.Row key={keyOf(l)}>
												<Table.Cell>{l.name}</Table.Cell>
												<Table.Cell textAlign='end'>{money(l.unitPrice)}</Table.Cell>
												<Table.Cell textAlign='end'>{l.qty}</Table.Cell>
												<Table.Cell textAlign='end'>{l.availableQty}</Table.Cell>
												<Table.Cell>
													<Input
														size='xs'
														type='number'
														min={0}
														max={l.availableQty}
														aria-label={`Return qty ${l.name}`}
														disabled={!num(l.availableQty)}
														borderColor={bad ? 'red.500' : undefined}
														value={qty[keyOf(l)] || ''}
														onChange={e => setQty(q => ({ ...q, [keyOf(l)]: e.target.value }))}
													/>
												</Table.Cell>
											</Table.Row>
										);
									})}
								</Table.Body>
							</Table.Root>
						</Box>
						<Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={4}>
							{field('Date', <Input size='sm' type='date' value={date} onChange={e => setDate(e.target.value)} />)}
							{field('Reason', <Dropdown size='sm' value={reason} onChange={setReason} items={opts(REASONS)} />)}
							{field('Condition', <Dropdown size='sm' value={condition} onChange={setCondition} items={opts(CONDITIONS)} />)}
							{field(sale ? 'Refund method' : 'Refund received by', <Dropdown size='sm' value={refund} onChange={setRefund} items={opts(REFUNDS)} />)}
							{field(sale ? 'Refund from account' : 'Deposit to account', <Dropdown size='sm' value={account} onChange={setAccount} placeholder='Choose account' items={accounts.map((a: any) => ({ value: String(a._id), label: a.name }))} />)}
						</Grid>
						{field('Note', <Textarea size='sm' rows={2} value={note} onChange={e => setNote(e.target.value)} />)}
						<Flex justify='space-between' align='center' wrap='wrap' gap={3}>
							<Text fontWeight={600}>Return total: {money(total)}</Text>
							<Flex gap={2}>
								<Button size='sm' variant='outline' onClick={() => router.push(sale ? '/salereturns' : '/purchasereturns')}>
									Cancel
								</Button>
								<Button size='sm' disabled={!picked.length || over} loading={saving.isLoading} onClick={submit}>
									Save
								</Button>
							</Flex>
						</Flex>
					</>
				)}
			</Flex>
		</Layout>
	);
};

export default ReturnPage;
