'use client';

import { FC, useState } from 'react';
import { Box, Button, Flex, IconButton, Input, Table, Text, Textarea } from '@chakra-ui/react';
import { Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { useGetAllQuery, usePostMutation } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { money, num } from './productTools';

/**
 * HK-25: DiziCashier's money screens. Withdraw / Deposit / Transfer / Cash Out (one form, the type chosen on top),
 * Pay Expense (pay from + rows of expense heads) and Incomes (deposit to + rows of income accounts). The pickers use
 * GET /api/accounting/accounts?kind=..., which hides merged duplicates. Each row is one record of the route.
 */

type Kind = 'transfer' | 'expense' | 'income';
const today = () => new Date().toISOString().slice(0, 10);
const TYPES = [
	{ value: 'withdraw', label: 'Withdraw' },
	{ value: 'deposit', label: 'Deposit' },
	{ value: 'transfer', label: 'Transfer' },
	{ value: 'cash-out', label: 'Cash Out' },
];

const useAccounts = (kind?: string) => {
	const { data } = useGetAllQuery({ path: 'accounting/accounts', limit: 1000, ...(kind ? { filters: { kind } } : {}) } as any);
	// Money accounts (cash, bank, wallet) show their balance on a second row; expense / income heads have none worth showing.
	const withBalance = !kind || kind === 'deposit';
	return ((data?.doc as any[]) || []).map(a => ({
		value: String(a._id),
		label: `${a.name}`,
		...(withBalance && { details: [`bal. BDT ${money(num(a.balance))}`] }),
	}));
};

const Field: FC<{ label: string; children: any; w?: string }> = ({ label, children, w }) => (
	<Box w={w}>
		<Text fontSize='xs' color='fg.muted' mb={1}>{label}</Text>
		{children}
	</Box>
);

const TransactionForm: FC<{ kind: Kind }> = ({ kind }) => {
	const router = useRouter();
	const [post, { isLoading }] = usePostMutation();
	const { data: outlets } = useGetAllQuery({ path: 'outlets', limit: 50 });
	const outlet = String((outlets?.doc as any[])?.[0]?._id || '');
	const all = useAccounts();
	const money_ = useAccounts('deposit');
	const heads = useAccounts(kind === 'expense' ? 'expense' : 'income');

	const [type, setType] = useState('transfer');
	const [date, setDate] = useState(today());
	const [from, setFrom] = useState('');
	const [to, setTo] = useState('');
	const [amount, setAmount] = useState('');
	const [note, setNote] = useState('');
	const [rows, setRows] = useState([{ head: '', amount: '', note: '' }]);

	const setRow = (i: number, p: Partial<(typeof rows)[number]>) => setRows(r => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
	const total = rows.reduce((t, r) => t + num(r.amount), 0);
	const title = kind === 'transfer' ? 'Withdraw / Deposit / Transfer / Cash Out' : kind === 'expense' ? 'Pay Expense' : 'Incomes';
	const route = kind === 'transfer' ? 'transactions' : kind === 'expense' ? 'expensetransactions' : 'incometransactions';
	const err = (t: string) => toaster.create({ type: 'error', title: t });

	const save = async () => {
		try {
			if (kind === 'transfer') {
				if (!from || !to) return err('Pick the From and To accounts');
				if (from === to) return err('From and To must differ');
				if (num(amount) <= 0) return err('Enter an amount');
				if (!outlet) return err('No outlet found');
				await post({ path: 'transactions', body: { date, from, to, amount: num(amount), type, note, outlet, name: TYPES.find(t => t.value === type)?.label } }).unwrap();
			} else {
				const used = rows.filter(r => r.head || num(r.amount));
				if (!from) return err(kind === 'expense' ? 'Pick the account to pay from' : 'Pick the account to deposit to');
				if (!used.length || used.some(r => !r.head || num(r.amount) <= 0)) return err('Each row needs a head and an amount');
				for (const r of used) {
					const body: any =
						kind === 'expense'
							? // No `type`: /expensetransactions adds type 'expense' itself and its validation refuses one sent in.
							  { date, from, to: r.head, amount: num(r.amount), outlet, note: r.note || note, name: heads.find(h => h.value === r.head)?.label }
							: { date, account: from, name: r.head, amount: num(r.amount), note: r.note || note };
					if (kind === 'expense' && !outlet) return err('No outlet found');
					await post({ path: route, body }).unwrap();
				}
			}
			toaster.create({ type: 'success', title: 'Saved' });
			router.push(`/${route}`);
		} catch (e: any) {
			err(e?.data?.message || 'Couldn’t save');
		}
	};

	return (
		<Layout title={title} path={route}>
			<Flex direction='column' gap={5} pb={10} maxW='1000px'>
				{kind === 'transfer' && (
					<Flex gap={2} wrap='wrap'>
						{TYPES.map(t => (
							<Button key={t.value} size='sm' variant={type === t.value ? 'solid' : 'outline'} onClick={() => setType(t.value)}>{t.label}</Button>
						))}
					</Flex>
				)}
				<Flex gap={4} wrap='wrap' align='flex-end'>
					<Field label='Date'><Input size='sm' type='date' value={date} onChange={e => setDate(e.target.value)} /></Field>
					{kind === 'transfer' ? (
						<>
							<Field label={type === 'deposit' ? 'Deposit from' : 'From'} w='240px'>
								<Dropdown size='sm' value={from} onChange={setFrom} items={all} placeholder='Select account' />
							</Field>
							<Field label={type === 'withdraw' ? 'Withdraw to' : 'To'} w='240px'>
								<Dropdown size='sm' value={to} onChange={setTo} items={all} placeholder='Select account' />
							</Field>
							<Field label='Amount'><Input size='sm' type='number' value={amount} onChange={e => setAmount(e.target.value)} /></Field>
						</>
					) : (
						<Field label={kind === 'expense' ? 'Pay from' : 'Deposit to'} w='260px'>
							<Dropdown size='sm' value={from} onChange={setFrom} items={money_} placeholder='Select account' />
						</Field>
					)}
				</Flex>

				{kind !== 'transfer' && (
					<Table.Root size='sm'>
						<Table.Header>
							<Table.Row bg='accent.solid' css={{ '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', textTransform: 'none', h: '36px', borderBottomWidth: 0 } }}>
								<Table.ColumnHeader>{kind === 'expense' ? 'Expense' : 'Income'}</Table.ColumnHeader>
								<Table.ColumnHeader w='160px' textAlign='right'>Amount</Table.ColumnHeader>
								<Table.ColumnHeader>Note</Table.ColumnHeader>
								<Table.ColumnHeader w='50px' />
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{rows.map((r, i) => (
								<Table.Row key={i}>
									<Table.Cell><Dropdown size='sm' value={r.head} onChange={v => setRow(i, { head: v })} items={heads} placeholder='Select' /></Table.Cell>
									<Table.Cell><Input size='sm' type='number' textAlign='right' value={r.amount} onChange={e => setRow(i, { amount: e.target.value })} /></Table.Cell>
									<Table.Cell><Input size='sm' value={r.note} onChange={e => setRow(i, { note: e.target.value })} /></Table.Cell>
									<Table.Cell><IconButton size='xs' variant='ghost' aria-label='Remove row' disabled={rows.length === 1} onClick={() => setRows(x => x.filter((_, j) => j !== i))}><Trash2 size={14} /></IconButton></Table.Cell>
								</Table.Row>
							))}
							<Table.Row fontWeight='600'>
								<Table.Cell>Total</Table.Cell>
								<Table.Cell textAlign='right'>{money(total)}</Table.Cell>
								<Table.Cell colSpan={2} />
							</Table.Row>
						</Table.Body>
					</Table.Root>
				)}
				{kind !== 'transfer' && (
					<Box><Button size='xs' variant='outline' onClick={() => setRows(r => [...r, { head: '', amount: '', note: '' }])}><Plus size={12} /> Add row</Button></Box>
				)}

				<Box maxW='560px'>
					<Text fontSize='xs' color='fg.muted' mb={1}>Note</Text>
					<Textarea size='sm' value={note} onChange={e => setNote(e.target.value)} />
				</Box>
				<Flex gap={3}>
					<Button size='sm' onClick={save} loading={isLoading}>Save</Button>
					<Button size='sm' variant='outline' onClick={() => router.push(`/${route}`)}>Cancel</Button>
				</Flex>
			</Flex>
		</Layout>
	);
};

export default TransactionForm;
