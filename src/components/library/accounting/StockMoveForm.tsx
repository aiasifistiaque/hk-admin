'use client';

import { FC, useState } from 'react';
import { Box, Button, Flex, IconButton, Input, Table, Text, Textarea } from '@chakra-ui/react';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { useGetAllQuery, usePostMutation } from '@/components/library/store';
import { type AccLine } from '@/components/library/store/services/accountingApi';
import { toaster } from '@/components/ui/toaster';
import LinePicker from './LinePicker';
import { money, num } from './productTools';

/**
 * HK-24: Stock Adjustment and Stock Transfer as DiziCashier has them, one row per product variant. A row is picked
 * from GET /api/accounting/lines (an item or one of its variants, with the stock of the chosen warehouse). An
 * adjustment states the new quantity (the books post the difference); a transfer states the quantity moved.
 */

type Row = { line: AccLine; qty: string };
const today = () => new Date().toISOString().slice(0, 10);
const label = (l: AccLine) => (l.variantName ? `${l.name} — ${l.variantName}` : l.name);

const StockMoveForm: FC<{ kind: 'adjustment' | 'transfer' }> = ({ kind }) => {
	const router = useRouter();
	const isAdj = kind === 'adjustment';
	const route = isAdj ? 'adjustments' : 'stock-transfers';
	const [post, { isLoading }] = usePostMutation();
	const { data: wh } = useGetAllQuery({ path: 'warehouses', limit: 100, sort: 'name' });
	const warehouses = ((wh?.doc as any[]) || []).map(w => ({ value: String(w._id), label: String(w.name) }));

	const [from, setFrom] = useState('');
	const [to, setTo] = useState('');
	const [date, setDate] = useState(today());
	const [note, setNote] = useState('');
	const [rows, setRows] = useState<Row[]>([]);
	const [pickerKey, setPickerKey] = useState(0);

	const source = from;
	const add = (line: AccLine) => {
		if (rows.some(r => r.line.key === line.key)) return toaster.create({ type: 'info', title: 'Already in the list' });
		setRows(r => [...r, { line, qty: isAdj ? String(line.inStock || 0) : '1' }]);
		setPickerKey(k => k + 1);
	};
	const setQty = (i: number, qty: string) => setRows(r => r.map((x, j) => (j === i ? { ...x, qty } : x)));

	const save = async () => {
		if (!source) return toaster.create({ type: 'error', title: isAdj ? 'Pick the warehouse' : 'Pick the warehouse to move from' });
		if (!isAdj && !to) return toaster.create({ type: 'error', title: 'Pick the warehouse to move to' });
		if (!isAdj && to === from) return toaster.create({ type: 'error', title: 'From and To must differ' });
		if (isAdj && !note.trim()) return toaster.create({ type: 'error', title: 'Give a reason' });
		if (!rows.length) return toaster.create({ type: 'error', title: 'Add at least one product' });
		const base = (r: Row) => ({ _id: r.line.stockId || undefined, item: r.line.item, variant: r.line.variantId || undefined, stockId: r.line.stockId || undefined, name: label(r.line), variantName: r.line.variantName, variantBarcode: r.line.barcode });
		const items = rows.map(r =>
			isAdj
				? { ...base(r), qty: num(r.line.inStock), adjustmentQty: num(r.qty), adjustedQty: num(r.qty) - num(r.line.inStock) }
				: { ...base(r), inHand: num(r.line.inStock), qty: num(r.qty), transferQty: num(r.qty), transferredQuantity: num(r.qty) },
		);
		if (!isAdj && items.some(i => i.qty <= 0)) return toaster.create({ type: 'error', title: 'Quantities must be above zero' });
		const body = isAdj ? { warehouse: from, date, reason: note.trim(), items } : { warehouseFrom: from, warehouseTo: to, date, note, items };
		try {
			await post({ path: route, body }).unwrap();
			toaster.create({ type: 'success', title: isAdj ? 'Stock adjusted' : 'Stock transferred' });
			router.push(`/${route}`);
		} catch (e: any) {
			toaster.create({ type: 'error', title: e?.data?.message || 'Couldn’t save' });
		}
	};

	return (
		<Layout
			title={isAdj ? 'Stock Adjustment' : 'Stock Transfer'}
			path={route}>
			<Flex direction='column' gap={5} pb={10} maxW='1100px'>
				<Flex gap={4} wrap='wrap' align='flex-end'>
					<Box w='240px'>
						<Text fontSize='xs' color='fg.muted' mb={1}>{isAdj ? 'Warehouse' : 'From warehouse'}</Text>
						<Dropdown size='sm' value={from} onChange={v => { setFrom(v); setRows([]); }} items={warehouses} placeholder='Select warehouse' />
					</Box>
					{!isAdj && (
						<Box w='240px'>
							<Text fontSize='xs' color='fg.muted' mb={1}>To warehouse</Text>
							<Dropdown size='sm' value={to} onChange={setTo} items={warehouses.filter(w => w.value !== from)} placeholder='Select warehouse' />
						</Box>
					)}
					<Box>
						<Text fontSize='xs' color='fg.muted' mb={1}>Date</Text>
						<Input size='sm' type='date' value={date} onChange={e => setDate(e.target.value)} />
					</Box>
				</Flex>

				<Box maxW='480px' key={pickerKey} opacity={source ? 1 : 0.5} pointerEvents={source ? 'auto' : 'none'}>
					<Text fontSize='xs' color='fg.muted' mb={1}>Add product (name, barcode or SKU){source ? '' : ' — pick the warehouse first'}</Text>
					<LinePicker kind='purchase' warehouse={source} value='' onPick={add} onClear={() => {}} />
				</Box>

				<Table.Root size='sm'>
					<Table.Header>
						<Table.Row bg='accent.solid' css={{ '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', textTransform: 'none', h: '36px', borderBottomWidth: 0 } }}>
							<Table.ColumnHeader>Product</Table.ColumnHeader>
							<Table.ColumnHeader>Barcode</Table.ColumnHeader>
							<Table.ColumnHeader textAlign='right'>In Hand</Table.ColumnHeader>
							<Table.ColumnHeader textAlign='right' w='160px'>{isAdj ? 'New Quantity' : 'Transfer Qty'}</Table.ColumnHeader>
							{isAdj && <Table.ColumnHeader textAlign='right'>Difference</Table.ColumnHeader>}
							<Table.ColumnHeader w='50px' />
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{!rows.length && (
							<Table.Row><Table.Cell colSpan={6} textAlign='center' color='fg.muted' py={6}>No products added yet.</Table.Cell></Table.Row>
						)}
						{rows.map((r, i) => (
							<Table.Row key={r.line.key}>
								<Table.Cell fontWeight='500'>{label(r.line)}</Table.Cell>
								<Table.Cell>{r.line.barcode || '--'}</Table.Cell>
								<Table.Cell textAlign='right'>{money(r.line.inStock)}</Table.Cell>
								<Table.Cell><Input size='sm' type='number' textAlign='right' value={r.qty} onChange={e => setQty(i, e.target.value)} /></Table.Cell>
								{isAdj && <Table.Cell textAlign='right'>{money(num(r.qty) - num(r.line.inStock))}</Table.Cell>}
								<Table.Cell>
									<IconButton size='xs' variant='ghost' aria-label='Remove' onClick={() => setRows(x => x.filter((_, j) => j !== i))}><Trash2 size={14} /></IconButton>
								</Table.Cell>
							</Table.Row>
						))}
					</Table.Body>
				</Table.Root>

				<Box maxW='560px'>
					<Text fontSize='xs' color='fg.muted' mb={1}>{isAdj ? 'Reason' : 'Note'}</Text>
					<Textarea size='sm' value={note} onChange={e => setNote(e.target.value)} placeholder={isAdj ? 'e.g. Regular Adjustment, damaged, recount' : 'Optional'} />
				</Box>

				<Flex gap={3}>
					<Button size='sm' onClick={save} loading={isLoading}>Save</Button>
					<Button size='sm' variant='outline' onClick={() => router.push(`/${route}`)}>Cancel</Button>
				</Flex>
			</Flex>
		</Layout>
	);
};

export default StockMoveForm;
