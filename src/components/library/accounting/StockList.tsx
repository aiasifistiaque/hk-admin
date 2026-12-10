'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Box, Button, Checkbox, Flex, Input, Skeleton, Table, Text } from '@chakra-ui/react';
import { History, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/library';
import { Dropdown, ErrorState } from '@/components/library/cl';
import { useGetAllQuery } from '@/components/library/store';
import { colourOf, flatImages, sizeOf } from './catalog';
import { idOf, money, num } from './productTools';

/**
 * HK-24: DiziCashier's stock list, one row per product variant x warehouse: image, product, colour / size, barcode,
 * warehouse, in hand, weighted average cost and stock value (from the Stocks rows, which the books' stock moves feed).
 * Filters: name or barcode, warehouse, hide zero. History opens the Stock Transaction Report for the product; Stock
 * Adjustment and Stock Transfer are the books' own forms (they pick the variant's stock row).
 */

const HEAD_CSS = { '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', py: 2, h: '36px', borderBottomWidth: 0 } };
const PER_PAGE = ['25', '50', '100', '200'];

const StockList: FC = () => {
	const router = useRouter();
	const [search, setSearch] = useState('');
	const [debounced, setDebounced] = useState('');
	const [warehouse, setWarehouse] = useState('');
	const [hideZero, setHideZero] = useState(false);
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState('50');

	useEffect(() => {
		const t = setTimeout(() => setDebounced(search.trim()), 300);
		return () => clearTimeout(t);
	}, [search]);
	useEffect(() => setPage(1), [debounced, warehouse, hideZero, limit]);

	const filters: Record<string, any> = {};
	if (warehouse) filters.warehouse = warehouse;
	const stocks = useGetAllQuery({ path: 'stocks', limit: 5000, search: debounced, sort: 'createdAt', filters });
	const items = useGetAllQuery({ path: 'items', limit: 1000, sort: 'name' });
	const whs = useGetAllQuery({ path: 'warehouses', limit: 100, sort: 'name' });

	const itemById = useMemo(() => new Map(((items.data?.doc as any[]) || []).map(i => [String(i._id), i])), [items.data]);
	const rows = useMemo(() => {
		const list = ((stocks.data?.doc as any[]) || []).map(s => {
			const it = itemById.get(idOf(s.item));
			const v = it?.variant?.find((x: any) => String(x._id) === idOf(s.variant));
			const image = flatImages(v?.images)[0] || (it?.images?.length ? flatImages(it.images)[0] : '') || it?.image || '';
			const qty = num(s.quantity);
			const cost = num(s.avgCost) || num(s.variantBuyPrice);
			return {
				id: String(s._id),
				item: idOf(s.item),
				name: s.item?.name || it?.name || s.productName || '(deleted product)',
				colour: v ? colourOf(v) : '',
				size: v ? sizeOf(v) : '',
				variantName: s.variantName || '',
				barcode: s.variantBarcode || s.item?.barcode || '',
				warehouse: s.warehouse?.name || '',
				qty,
				cost,
				value: qty * cost,
				image,
			};
		});
		return hideZero ? list.filter(r => r.qty !== 0) : list;
	}, [stocks.data, itemById, hideZero]);

	const pageSize = Number(limit);
	const pages = Math.max(1, Math.ceil(rows.length / pageSize));
	const shown = rows.slice((page - 1) * pageSize, page * pageSize);
	const totalQty = rows.reduce((t, r) => t + r.qty, 0);
	const totalValue = rows.reduce((t, r) => t + r.value, 0);
	const loading = stocks.isLoading || items.isLoading;

	return (
		<Layout
			title='Stock List'
			path='stocks'>
			<Flex
				direction='column'
				gap={5}
				pb={10}>
				<Flex
					gap={3}
					wrap='wrap'
					align='flex-end'>
					<Box>
						<Text fontSize='xs' color='fg.muted' mb={1}>Product name or barcode</Text>
						<Input
							size='sm'
							w='260px'
							placeholder='Product name or barcode'
							value={search}
							onChange={e => setSearch(e.target.value)}
						/>
					</Box>
					<Box w='220px'>
						<Text fontSize='xs' color='fg.muted' mb={1}>Warehouse</Text>
						<Dropdown
							size='sm'
							value={warehouse}
							onChange={setWarehouse}
							items={[{ value: '', label: 'All warehouses' }, ...((whs.data?.doc as any[]) || []).map(w => ({ value: String(w._id), label: String(w.name) }))]}
						/>
					</Box>
					<Checkbox.Root
						size='sm'
						checked={hideZero}
						onCheckedChange={e => setHideZero(!!e.checked)}>
						<Checkbox.HiddenInput />
						<Checkbox.Control />
						<Checkbox.Label>Hide zero stock</Checkbox.Label>
					</Checkbox.Root>
					<Box flex='1' />
					<Button size='sm' variant='outline' onClick={() => router.push('/adjustments/new')}>
						<Plus size={14} /> Stock Adjustment
					</Button>
					<Button size='sm' variant='outline' onClick={() => router.push('/stock-transfers/new')}>
						<Plus size={14} /> Stock Transfer
					</Button>
				</Flex>

				{stocks.isError ? (
					<ErrorState
						message='Couldn’t load the stock'
						onRetry={() => stocks.refetch()}
					/>
				) : (
					<Table.Root size='sm'>
						<Table.Header>
							<Table.Row
								bg='accent.solid'
								css={HEAD_CSS}>
								<Table.ColumnHeader w='60px'>Image</Table.ColumnHeader>
								<Table.ColumnHeader>Product</Table.ColumnHeader>
								<Table.ColumnHeader>Colour</Table.ColumnHeader>
								<Table.ColumnHeader>Size</Table.ColumnHeader>
								<Table.ColumnHeader>Barcode</Table.ColumnHeader>
								<Table.ColumnHeader>Warehouse</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='right'>In Hand</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='right'>Avg Cost</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='right'>Stock Value</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='right'>History</Table.ColumnHeader>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{loading &&
								[0, 1, 2, 3].map(i => (
									<Table.Row key={i}>
										<Table.Cell colSpan={10}>
											<Skeleton h='32px' />
										</Table.Cell>
									</Table.Row>
								))}
							{!loading && shown.length === 0 && (
								<Table.Row>
									<Table.Cell colSpan={10} textAlign='center' color='fg.muted' py={6}>
										No stock matches these filters.
									</Table.Cell>
								</Table.Row>
							)}
							{shown.map(r => (
								<Table.Row key={r.id} _hover={{ bg: 'bg.subtle' }}>
									<Table.Cell>
										{r.image ? (
											// eslint-disable-next-line @next/next/no-img-element
											<img src={r.image} alt='' loading='lazy' style={{ width: 34, height: 34, objectFit: 'cover', borderRadius: 4 }} />
										) : (
											<Box w='34px' h='34px' rounded='sm' bg='bg.muted' />
										)}
									</Table.Cell>
									<Table.Cell fontWeight='500'>{r.name}</Table.Cell>
									<Table.Cell>{r.colour || r.variantName || '--'}</Table.Cell>
									<Table.Cell>{r.size || '--'}</Table.Cell>
									<Table.Cell>{r.barcode || '--'}</Table.Cell>
									<Table.Cell>{r.warehouse}</Table.Cell>
									<Table.Cell textAlign='right' fontVariantNumeric='tabular-nums'>{money(r.qty)}</Table.Cell>
									<Table.Cell textAlign='right' fontVariantNumeric='tabular-nums'>{money(r.cost)}</Table.Cell>
									<Table.Cell textAlign='right' fontVariantNumeric='tabular-nums'>{money(r.value)}</Table.Cell>
									<Table.Cell textAlign='right'>
										<Button
											size='xs'
											variant='ghost'
											aria-label='Stock history'
											onClick={() => router.push(`/reports/stock-transactions?product=${r.item}&from=${new Date().getFullYear()}-01-01&to=${new Date().toISOString().slice(0, 10)}&run=1`)}>
											<History size={14} />
										</Button>
									</Table.Cell>
								</Table.Row>
							))}
						</Table.Body>
						{!loading && rows.length > 0 && (
							<Table.Footer>
								<Table.Row fontWeight='600'>
									<Table.Cell colSpan={6}>Total ({rows.length} rows)</Table.Cell>
									<Table.Cell textAlign='right' fontVariantNumeric='tabular-nums'>{money(totalQty)}</Table.Cell>
									<Table.Cell />
									<Table.Cell textAlign='right' fontVariantNumeric='tabular-nums'>{money(totalValue)}</Table.Cell>
									<Table.Cell />
								</Table.Row>
							</Table.Footer>
						)}
					</Table.Root>
				)}

				<Flex align='center' justify='space-between' gap={4} wrap='wrap' fontSize='sm'>
					<Text color='fg.muted'>Total Items: {rows.length}</Text>
					<Flex align='center' gap={3}>
						{pages > 1 && (
							<Flex align='center' gap={2}>
								<Button size='xs' variant='outline' disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
								<Text color='fg.muted'>Page {page} of {pages}</Text>
								<Button size='xs' variant='outline' disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</Button>
							</Flex>
						)}
						<Text color='fg.muted'>Items per page:</Text>
						<Box w='80px'>
							<Dropdown size='xs' value={limit} onChange={setLimit} items={PER_PAGE.map(v => ({ value: v, label: v }))} />
						</Box>
					</Flex>
				</Flex>
			</Flex>
		</Layout>
	);
};

export default StockList;
