'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Box, Button, Checkbox, Flex, Input, Table, Text } from '@chakra-ui/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { RefreshCw, Search } from 'lucide-react';
import { Layout } from '@/components/library';
import { useAppDispatch, useAppSelector } from '../hooks';
import { setCurrentPath, updateTable } from '../store/slices/tableSlice';
import ResultContainer from '../components/table/table-components/pagination/ResultContainer';
import { Dropdown } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import { ORDER_STATUSES, STATUS_LABEL, STATUS_TONE, normalizeStatus, useGetOnlineOrdersQuery, useGetOrderImagesQuery, useSetOrderStatusMutation } from '../store/services/onlineOrdersApi';
import { LineText, StatusBadge, Thumb, courierOf, customerOf, dmy, lineImage, methodOf, sourceOf } from './orderUi';
import { money } from './productTools';

/**
 * Online orders (HK-20): the website's orders by status, with the lines' pictures, the money, how it is paid and which
 * courier has it. A row opens the order; ticked rows change status together. On a phone each order is a card.
 */


const OnlineOrders: FC = () => {
	const router = useRouter();
	const params = useSearchParams();
	const [status, setStatus] = useState(params.get('status') || '');
	// Paging is the table slice's, the same pager (bottom bar, page size, Total) every list uses.
	const dispatch = useAppDispatch();
	const { page, limit } = useAppSelector((st: any) => st.table);
	useEffect(() => {
		dispatch(setCurrentPath('online-orders'));
	}, []); // eslint-disable-line react-hooks/exhaustive-deps
	const [search, setSearch] = useState('');
	const [term, setTerm] = useState('');
	const [picked, setPicked] = useState<Record<string, boolean>>({});
	const [bulk, setBulk] = useState('');
	const [busy, setBusy] = useState(false);

	const { data, isFetching, refetch, error } = useGetOnlineOrdersQuery({ status: status || undefined, page, limit, search: term || undefined });
	const rows = useMemo(() => data?.doc || [], [data]);
	const counts = data?.counts || {};
	const itemIds = useMemo(() => [...new Set(rows.flatMap((o: any) => (o.items || []).map((l: any) => String(l._id || l.item || ''))).filter(Boolean))].sort(), [rows]);
	const images = useGetOrderImagesQuery(itemIds, { skip: !itemIds.length }).data || {};
	const [setOrderStatus] = useSetOrderStatusMutation();

	useEffect(() => {
		dispatch(updateTable({ page: 1 }));
	}, [status, term]); // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => setPicked({}), [status, page, term]);

	const pickedIds = Object.keys(picked).filter(k => picked[k]);
	const allOn = rows.length > 0 && rows.every((o: any) => picked[o._id]);
	const countOf = (key: string) => (key === '' ? counts.all ?? Object.values(counts).reduce((s: number, v: any) => s + (Number(v) || 0), 0) : counts[key] ?? 0);

	const applyBulk = async () => {
		if (!bulk || !pickedIds.length) return;
		setBusy(true);
		let failed = 0;
		let lastMessage = '';
		for (const id of pickedIds) {
			const res: any = await setOrderStatus({ id, status: bulk as any });
			if (res?.error) {
				failed++;
				lastMessage = res.error?.data?.message || (res.error?.status === 404 ? 'This server does not have the order status route yet (backend HK-14).' : '');
			}
		}
		setBusy(false);
		if (failed) toaster.create({ title: `${failed} of ${pickedIds.length} orders not changed`, description: lastMessage || 'Try again.', type: 'error' });
		else toaster.create({ title: `${pickedIds.length} orders set to ${STATUS_LABEL[bulk as keyof typeof STATUS_LABEL]}`, type: 'success' });
		setPicked({});
		setBulk('');
	};

	const tabs = [{ key: '', label: 'All', tone: 'gray' }, ...ORDER_STATUSES.map(s => ({ key: s as string, label: STATUS_LABEL[s], tone: STATUS_TONE[s] as string }))];

	return (
		<Layout
			title='Online Orders'
			path='online-orders'>
			<Flex
				direction='column'
				gap={4}
				pb={16}>
				<Text
					fontSize='sm'
					color='fg.muted'>
					Orders placed on the website. An order is booked as a sale once it is confirmed.
				</Text>
				<Flex
					gap={2}
					wrap='wrap'>
					{tabs.map(t => {
						const on = status === t.key;
						return (
							<Button
								key={t.key || 'all'}
								size='sm'
								h='32px'
								px={3}
								variant='outline'
								aria-pressed={on}
								borderColor={on ? `${t.tone}.solid` : 'border'}
								bg={on ? `${t.tone}.solid` : 'transparent'}
								color={on ? `${t.tone}.contrast` : t.tone === 'gray' ? 'fg' : `${t.tone}.fg`}
								_hover={{ bg: on ? `${t.tone}.solid` : `${t.tone}.subtle` }}
								onClick={() => setStatus(t.key)}>
								{t.label}
								<Text
									as='span'
									ml={1.5}
									opacity={0.8}
									fontVariantNumeric='tabular-nums'>
									{countOf(t.key)}
								</Text>
							</Button>
						);
					})}
				</Flex>
				<Flex
					gap={2}
					wrap='wrap'
					align='center'>
					<Flex
						flex='1'
						minW='220px'
						maxW='420px'
						gap={1}>
						<Input
							size='sm'
							placeholder='Order no, name or phone'
							value={search}
							onChange={e => setSearch(e.target.value)}
							onKeyDown={e => e.key === 'Enter' && setTerm(search.trim())}
						/>
						<Button
							size='sm'
							variant='outline'
							aria-label='Search'
							onClick={() => setTerm(search.trim())}>
							<Search size={14} />
						</Button>
					</Flex>
					<Button
						size='sm'
						variant='outline'
						aria-label='Refresh'
						loading={isFetching}
						onClick={() => refetch()}>
						<RefreshCw size={14} />
					</Button>
					{pickedIds.length > 0 && (
						<Flex
							gap={2}
							align='center'
							wrap='wrap'>
							<Text fontSize='sm'>{pickedIds.length} selected</Text>
							<Box w='180px'>
								<Dropdown
									size='sm'
									value={bulk}
									onChange={setBulk}
									placeholder='Change status to…'
									items={ORDER_STATUSES.map(s => ({ value: s, label: STATUS_LABEL[s] }))}
								/>
							</Box>
							<Button
								size='sm'
								disabled={!bulk}
								loading={busy}
								onClick={applyBulk}>
								Apply
							</Button>
						</Flex>
					)}
				</Flex>

				{error && (
					<Text
						color='red.500'
						fontSize='sm'>
						The orders could not be loaded.
					</Text>
				)}

				{/* Desktop: a table */}
				<Box
					display={{ base: 'none', lg: 'block' }}
					borderWidth='1px'
					borderColor='border'
					rounded='md'
					overflowX='auto'>
					<Table.Root size='sm'>
						<Table.Header>
							<Table.Row>
								<Table.ColumnHeader w='40px'>
									<Checkbox.Root
										size='sm'
										checked={allOn}
										onCheckedChange={e => setPicked(e.checked ? Object.fromEntries(rows.map((o: any) => [o._id, true])) : {})}>
										<Checkbox.HiddenInput aria-label='Select all' />
										<Checkbox.Control />
									</Checkbox.Root>
								</Table.ColumnHeader>
								<Table.ColumnHeader>Order</Table.ColumnHeader>
								<Table.ColumnHeader>Customer</Table.ColumnHeader>
								<Table.ColumnHeader>Items</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='end'>Total / Due</Table.ColumnHeader>
								<Table.ColumnHeader>Payment</Table.ColumnHeader>
								<Table.ColumnHeader>Courier</Table.ColumnHeader>
								<Table.ColumnHeader>Status</Table.ColumnHeader>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{rows.map((o: any) => {
								const c = customerOf(o);
								const courier = courierOf(o);
								return (
									<Table.Row
										key={o._id}
										cursor='pointer'
										_hover={{ bg: 'bg.muted' }}
										onClick={() => router.push(`/online-orders/${o._id}`)}>
										<Table.Cell onClick={e => e.stopPropagation()}>
											<Checkbox.Root
												size='sm'
												checked={!!picked[o._id]}
												onCheckedChange={e => setPicked(p => ({ ...p, [o._id]: !!e.checked }))}>
												<Checkbox.HiddenInput aria-label={`Select ${o.invoice}`} />
												<Checkbox.Control />
											</Checkbox.Root>
										</Table.Cell>
										<Table.Cell>
											<Text fontWeight={600}>#{o.invoice}</Text>
											<Text
												fontSize='xs'
												color='fg.muted'>
												{dmy(o.orderDate || o.createdAt)} · {sourceOf(o)}
											</Text>
										</Table.Cell>
										<Table.Cell maxW='240px'>
											<Text fontWeight={500}>{c.name}</Text>
											<Text
												fontSize='xs'
												color='fg.muted'>
												{c.phone}
											</Text>
											<Text
												fontSize='xs'
												color='fg.muted'
												lineClamp={1}>
												{c.address}
											</Text>
										</Table.Cell>
										<Table.Cell>
											<Flex
												gap={2}
												align='center'>
												{(o.items || []).slice(0, 3).map((l: any, i: number) => (
													<Thumb
														key={i}
														src={lineImage(l, images)}
														qty={l.qty}
													/>
												))}
												{(o.items || []).length > 3 && (
													<Text
														fontSize='xs'
														color='fg.muted'>
														+{o.items.length - 3}
													</Text>
												)}
											</Flex>
											<Text
												fontSize='xs'
												color='fg.muted'
												mt={1}
												lineClamp={1}
												maxW='220px'>
												{(o.items || []).map((l: any) => l.name).join(', ')}
											</Text>
										</Table.Cell>
										<Table.Cell
											textAlign='end'
											fontVariantNumeric='tabular-nums'>
											<Text fontWeight={600}>{money(o.total)}</Text>
											<Text
												fontSize='xs'
												color={Number(o.dueAmount) > 0 ? 'red.500' : 'fg.muted'}>
												{Number(o.dueAmount) > 0 ? `Due ${money(o.dueAmount)}` : `Paid ${money(o.paidAmount)}`}
											</Text>
										</Table.Cell>
										<Table.Cell>{methodOf(o)}</Table.Cell>
										<Table.Cell>
											<Text fontSize='sm'>{courier.name || '—'}</Text>
											{courier.track && (
												<Text
													fontSize='xs'
													color='fg.muted'>
													{courier.track}
												</Text>
											)}
										</Table.Cell>
										<Table.Cell>
											<StatusBadge status={o.status} />
										</Table.Cell>
									</Table.Row>
								);
							})}
							{!rows.length && (
								<Table.Row>
									<Table.Cell
										colSpan={8}
										textAlign='center'
										color='fg.muted'
										py={8}>
										{isFetching ? 'Loading…' : 'No orders here.'}
									</Table.Cell>
								</Table.Row>
							)}
						</Table.Body>
					</Table.Root>
				</Box>

				{/* Phone and tablet: one card per order */}
				<Flex
					display={{ base: 'flex', lg: 'none' }}
					direction='column'
					gap={3}>
					{rows.map((o: any) => {
						const c = customerOf(o);
						const courier = courierOf(o);
						return (
							<Box
								key={o._id}
								borderWidth='1px'
								borderColor='border'
								rounded='md'
								p={3}
								onClick={() => router.push(`/online-orders/${o._id}`)}
								cursor='pointer'>
								<Flex
									justify='space-between'
									align='center'
									gap={2}>
									<Flex
										align='center'
										gap={2}
										onClick={e => e.stopPropagation()}>
										<Checkbox.Root
											size='sm'
											checked={!!picked[o._id]}
											onCheckedChange={e => setPicked(p => ({ ...p, [o._id]: !!e.checked }))}>
											<Checkbox.HiddenInput aria-label={`Select ${o.invoice}`} />
											<Checkbox.Control />
										</Checkbox.Root>
										<Text fontWeight={600}>#{o.invoice}</Text>
									</Flex>
									<StatusBadge status={o.status} />
								</Flex>
								<Text
									fontSize='xs'
									color='fg.muted'
									mt={1}>
									{dmy(o.orderDate || o.createdAt)} · {sourceOf(o)} · {methodOf(o)}
								</Text>
								<Text
									mt={2}
									fontWeight={500}>
									{c.name} {c.phone && <Text as='span' color='fg.muted' fontWeight={400}>· {c.phone}</Text>}
								</Text>
								{c.address && (
									<Text
										fontSize='xs'
										color='fg.muted'
										lineClamp={2}>
										{c.address}
									</Text>
								)}
								<Flex
									gap={3}
									mt={2}
									overflowX='auto'>
									{(o.items || []).map((l: any, i: number) => (
										<Flex
											key={i}
											gap={2}
											align='center'
											minW='0'>
											<Thumb
												src={lineImage(l, images)}
												qty={l.qty}
											/>
											<LineText line={l} />
										</Flex>
									))}
								</Flex>
								<Flex
									justify='space-between'
									mt={2}
									fontSize='sm'>
									<Text color='fg.muted'>{courier.name ? `${courier.name} ${courier.track}` : 'No courier'}</Text>
									<Text
										fontWeight={600}
										fontVariantNumeric='tabular-nums'>
										{money(o.total)}
										{Number(o.dueAmount) > 0 && (
											<Text
												as='span'
												color='red.500'
												fontWeight={400}>
												{' '}
												· due {money(o.dueAmount)}
											</Text>
										)}
									</Text>
								</Flex>
							</Box>
						);
					})}
					{!rows.length && (
						<Text
							textAlign='center'
							color='fg.muted'
							py={8}>
							{isFetching ? 'Loading…' : 'No orders here.'}
						</Text>
					)}
				</Flex>

				<ResultContainer data={{ totalDocs: data?.totalDocs ?? 0, totalPages: Math.max(1, Math.ceil((data?.totalDocs || 0) / (limit || 25))) }} />
			</Flex>
		</Layout>
	);
};

export default OnlineOrders;
