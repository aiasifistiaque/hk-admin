'use client';

import { FC, useMemo, useState } from 'react';
import { Badge, Box, Button, Flex, Grid, Input, Table, Tabs, Text, Textarea } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Printer, Truck } from 'lucide-react';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton, Layout } from '@/components/library';
import { styles } from '@/components/library/config';
import { ConsoleTabs } from '../cl';
import { Crumbs } from '../cl';
import { HOME } from '../config/lib/constants/panel';
import { useGetByIdQuery } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { STATUS_LABEL, STATUS_TONE, normalizeStatus, useGetOrderImagesQuery, useGetOrderProductsQuery, useSetOrderStatusMutation, type OrderStatus } from '../store/services/onlineOrdersApi';
import { StatusBadge, Thumb, courierOf, customerOf, dmyTime, lineImage, lineOptions, methodOf, sourceOf } from './orderUi';
import { fetchPdf, type PdfSize } from './pdf';
import OrderCourier from './SendToCourier';
import { money } from './productTools';
import { groupStock, toProduct, variantLabel, type ProductRow, type VariantRow } from './catalog';

/**
 * One online order (HK-20): the customer, the lines with their pictures, the money, and the status timeline with a
 * button for each step the order can take next. Print opens the backend PDF (A4 or an 80 mm slip).
 */

type Step = { to: OrderStatus; label: string; tone?: string; ship?: boolean; danger?: boolean };

// What an order in each status can do next. Confirm is also "convert to a sale": the books book it then (PLAN_V2 D9).
const NEXT: Record<OrderStatus, Step[]> = {
	pending: [
		{ to: 'confirmed', label: 'Confirm (convert to sale)' },
		{ to: 'cancelled', label: 'Cancel order', danger: true },
	],
	confirmed: [
		{ to: 'processing', label: 'Start processing' },
		{ to: 'ready-to-ship', label: 'Ready to ship' },
		{ to: 'cancelled', label: 'Cancel order', danger: true },
	],
	processing: [
		{ to: 'ready-to-ship', label: 'Ready to ship' },
		{ to: 'cancelled', label: 'Cancel order', danger: true },
	],
	'ready-to-ship': [
		{ to: 'shipped', label: 'Mark shipped (by hand)', ship: true },
		{ to: 'cancelled', label: 'Cancel order', danger: true },
	],
	shipped: [
		{ to: 'delivered', label: 'Mark delivered' },
		{ to: 'returned', label: 'Mark returned', danger: true },
	],
	delivered: [{ to: 'returned', label: 'Mark returned', danger: true }],
	cancelled: [],
	returned: [],
};

const Card: FC<{ title: string; children: any }> = ({ title, children }) => (
	<Box
		borderWidth='1px'
		borderColor='border'
		rounded='md'
		p={4}>
		<Text
			fontSize='xs'
			textTransform='uppercase'
			letterSpacing='wider'
			color='fg.muted'
			mb={2}>
			{title}
		</Text>
		{children}
	</Box>
);

const Row: FC<{ label: string; children: any; strong?: boolean }> = ({ label, children, strong }) => (
	<Flex
		justify='space-between'
		gap={4}
		py={0.5}
		fontSize='sm'
		fontWeight={strong ? 600 : 400}>
		<Text color={strong ? 'fg' : 'fg.muted'}>{label}</Text>
		<Text fontVariantNumeric='tabular-nums'>{children}</Text>
	</Flex>
);

const Fact: FC<{ label: string; children: any }> = ({ label, children }) => (
	<Box minW={0}>
		<Text
			fontSize='xs'
			color='fg.muted'>
			{label}
		</Text>
		<Text
			fontSize='sm'
			fontWeight={500}
			lineClamp={2}>
			{children || '—'}
		</Text>
	</Box>
);

/** Stock in words: out, low (at or under the reorder level) or fine. */
const stockTone = (qty: number, min: number) => (qty <= 0 ? 'red' : qty <= min ? 'orange' : 'green');

/** The second tab: every product on the order with what matters for packing it — codes, prices, stock by variant and warehouse. */
const ProductsTab: FC<{ lines: any[]; ids: string[]; products: Map<string, ProductRow>; images: Record<string, string>; loading: boolean; onOpen: (id: string) => void }> = ({ lines, ids, products, images, loading, onOpen }) => {
	if (loading)
		return (
			<Text
				color='fg.muted'
				py={6}>
				Loading products…
			</Text>
		);
	if (!ids.length)
		return (
			<Text
				color='fg.muted'
				py={6}>
				This order has no products.
			</Text>
		);
	return (
		<Flex
			direction='column'
			gap={5}>
			{ids.map(pid => {
				const p = products.get(pid);
				const ordered = lines.filter(l => String(l._id || l.item || '') === pid);
				if (!p)
					return (
						<Card
							key={pid}
							title='Product'>
							<Text fontSize='sm'>{ordered[0]?.name || pid}</Text>
							<Text
								fontSize='xs'
								color='fg.muted'>
								This product is no longer in the catalogue.
							</Text>
						</Card>
					);
				const raw = p.raw || {};
				const min = Number(raw.minStock) || 0;
				const cats = ((raw.categories || []) as any[]).map(c => c?.name).filter(Boolean).join(', ');
				const qtyFor = (v: VariantRow) => ordered.filter(l => (v.id ? String(l.variantId || '') === v.id : true)).reduce((t, l) => t + (Number(l.qty) || 0), 0);
				return (
					<Box
						key={pid}
						borderWidth='1px'
						borderColor='border'
						rounded='md'
						overflow='hidden'>
						<Flex
							gap={3}
							align='center'
							p={4}
							wrap='wrap'>
							<Thumb
								src={lineImage(ordered[0], images) || p.image}
								size='56px'
							/>
							<Box
								flex='1'
								minW='200px'>
								<Text fontWeight={600}>{p.name}</Text>
								<Flex
									gap={2}
									mt={1}
									wrap='wrap'>
									{p.status && (
										<Badge
											variant='subtle'
											colorPalette={p.status === 'published' ? 'green' : 'gray'}>
											{p.status}
										</Badge>
									)}
									<Badge
										variant='subtle'
										colorPalette={stockTone(p.inStock, min)}>
										{p.inStock <= 0 ? 'Out of stock' : `${p.inStock} in stock`}
									</Badge>
								</Flex>
							</Box>
							<Button
								size='xs'
								variant='outline'
								onClick={() => onOpen(pid)}>
								Open product <ExternalLink size={12} />
							</Button>
						</Flex>
						<Grid
							templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
							gap={4}
							px={4}
							pb={4}>
							<Fact label='SKU'>{p.sku}</Fact>
							<Fact label='Barcode'>{p.barcode || p.code}</Fact>
							<Fact label='Category'>{cats}</Fact>
							<Fact label='Brand'>{raw.brand?.name}</Fact>
							<Fact label='Selling price'>{money(p.price)}</Fact>
							<Fact label='Buying price'>{money(p.buyPrice)}</Fact>
							<Fact label='Reorder level'>{min ? String(min) : ''}</Fact>
							<Fact label='Variants'>{p.hasVariant ? String(p.variants.length) : 'None'}</Fact>
						</Grid>
						<Box
							overflowX='auto'
							borderTopWidth='1px'
							borderColor='border'>
							<Table.Root
								size='sm'
								minW='640px'>
								<Table.Header>
									<Table.Row>
										<Table.ColumnHeader>{p.hasVariant ? 'Variant' : 'Stock'}</Table.ColumnHeader>
										<Table.ColumnHeader>SKU</Table.ColumnHeader>
										<Table.ColumnHeader>Barcode</Table.ColumnHeader>
										<Table.ColumnHeader textAlign='end'>Price</Table.ColumnHeader>
										<Table.ColumnHeader textAlign='end'>Ordered</Table.ColumnHeader>
										<Table.ColumnHeader textAlign='end'>In stock</Table.ColumnHeader>
										<Table.ColumnHeader>Warehouses</Table.ColumnHeader>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{(p.hasVariant ? (p.variants.some(v => qtyFor(v) > 0) ? p.variants.filter(v => qtyFor(v) > 0) : p.variants) : p.variants.slice(0, 1)).map(v => {
										const q = qtyFor(v);
										return (
											<Table.Row
												key={v.key}
												bg={q > 0 ? 'bg.subtle' : undefined}>
												<Table.Cell fontSize='sm'>{p.hasVariant ? variantLabel(v) : 'Total'}</Table.Cell>
												<Table.Cell
													fontSize='sm'
													fontFamily='mono'>
													{v.sku || '—'}
												</Table.Cell>
												<Table.Cell
													fontSize='sm'
													fontFamily='mono'>
													{v.barcode || '—'}
												</Table.Cell>
												<Table.Cell
													textAlign='end'
													fontVariantNumeric='tabular-nums'>
													{money(v.price)}
												</Table.Cell>
												<Table.Cell
													textAlign='end'
													fontWeight={q > 0 ? 600 : 400}
													color={q > 0 ? undefined : 'fg.subtle'}>
													{q || '—'}
												</Table.Cell>
												<Table.Cell
													textAlign='end'
													fontWeight={600}
													color={`${stockTone(v.inStock, min)}.500`}
													fontVariantNumeric='tabular-nums'>
													{v.inStock}
												</Table.Cell>
												<Table.Cell
													fontSize='xs'
													color='fg.muted'>
													{v.byWarehouse.filter(w => w.qty !== 0).map(w => `${w.name || 'Warehouse'} ${w.qty}`).join(' · ') || '—'}
												</Table.Cell>
											</Table.Row>
										);
									})}
								</Table.Body>
							</Table.Root>
						</Box>
					</Box>
				);
			})}
		</Flex>
	);
};

const OrderDetail: FC<{ id: string }> = ({ id }) => {
	const router = useRouter();
	const order = useGetByIdQuery({ path: 'sales', id }) as any;
	const o = order.data;
	const lines: any[] = o?.items || [];
	const itemIds = [...new Set(lines.map(l => String(l._id || l.item || '')).filter(Boolean))].sort();
	const images = useGetOrderImagesQuery(itemIds, { skip: !itemIds.length }).data || {};
	const [setStatus] = useSetOrderStatusMutation();
	const fetched = useGetOrderProductsQuery(itemIds, { skip: !itemIds.length }).data;
	const [tab, setTab] = useState('order');

	// Each ordered product with its variants and the stock they hold, by item id.
	const products = useMemo(() => {
		const grouped = groupStock(fetched?.stocks || []);
		const map = new Map<string, ProductRow>();
		(fetched?.items || []).forEach(it => map.set(String(it._id), toProduct(it, grouped)));
		return map;
	}, [fetched]);
	const variantOf = (l: any): VariantRow | undefined => {
		const p = products.get(String(l._id || l.item || ''));
		return p?.variants.find(v => v.id && v.id === String(l.variantId || '')) || (p && !p.hasVariant ? p.variants[0] : undefined);
	};

	const [note, setNote] = useState('');
	const [busy, setBusy] = useState('');
	const [ship, setShip] = useState(false);
	const [courier, setCourier] = useState('');
	const [tracking, setTracking] = useState('');

	if (!o)
		return (
			<Layout
				title='Online Order'
				path='online-orders'>
				<Text
					color='fg.muted'
					py={10}>
					{order.isError ? 'This order could not be found.' : 'Loading…'}
				</Text>
			</Layout>
		);

	const status = normalizeStatus(o.status);
	const c = customerOf(o);
	const cr = courierOf(o);
	const history: any[] = Array.isArray(o.statusHistory) && o.statusHistory.length ? o.statusHistory : [{ status: 'pending', at: o.createdAt, note: 'Order placed' }];

	const move = async (to: OrderStatus, extra: { courier?: string; trackingNo?: string } = {}) => {
		setBusy(to);
		const res: any = await setStatus({ id, status: to, note: note.trim() || undefined, ...extra });
		setBusy('');
		if (res?.error) {
			toaster.create({
				title: 'Status not changed',
				description: res.error?.status === 404 ? 'This server does not have the order status route yet (backend HK-14).' : res.error?.data?.message || 'Try again.',
				type: 'error',
			});
			return;
		}
		toaster.create({ title: `Order ${STATUS_LABEL[to].toLowerCase()}`, type: 'success' });
		setNote('');
		setShip(false);
		order.refetch?.();
	};

	const print = async (size: PdfSize) => {
		const tab = window.open('', '_blank');
		try {
			const url = await fetchPdf('order', id, { size });
			if (tab) tab.location.href = url;
		} catch (e: any) {
			tab?.close();
			toaster.create({ title: 'The invoice could not be made', description: e?.message, type: 'error' });
		}
	};

	return (
		<Layout
			title={`Order #${o.invoice}`}
			path={`online-orders/${id}`}>
			<Flex
				direction='column'
				gap={5}
				pb={10}>
				<Crumbs
					data={[
						{ href: HOME, title: 'Home' },
						{ href: '/online-orders', title: 'Orders' },
						{ href: '', title: `Order #${o.invoice}` },
					]}
				/>
				<Flex
					justify='space-between'
					align='center'
					wrap='wrap'
					gap={3}>
					<Flex
						align='center'
						gap={3}
						wrap='wrap'>
						<StatusBadge status={o.status} />
						<Text
							fontSize='sm'
							color='fg.muted'>
							{dmyTime(o.orderDate || o.createdAt)} · {sourceOf(o)}
						</Text>
					</Flex>
					<Flex
						gap={2}
						wrap='wrap'>
						<Button
							size='sm'
							variant='outline'
							onClick={() => print('a4')}>
							<Printer size={14} /> Print A4
						</Button>
						<Button
							size='sm'
							variant='outline'
							onClick={() => print('80')}>
							<Printer size={14} /> Print 80 mm
						</Button>
						<Button
							size='sm'
							variant='ghost'
							onClick={() => router.push('/online-orders')}>
							Back to orders
						</Button>
					</Flex>
				</Flex>

				<ConsoleTabs
					tabs={[
						{ value: 'order', label: 'Order' },
						{ value: 'products', label: `Products${itemIds.length ? ` (${itemIds.length})` : ''}` },
					]}
					value={tab}
					onChange={setTab}>
					<Tabs.Content value='order'>
				<Grid
					templateColumns={{ base: '1fr', lg: '2fr 1fr' }}
					gap={5}>
					<Flex
						direction='column'
						gap={5}>
						<Card title='Items'>
							<Box overflowX='auto'>
								<Table.Root
									size='sm'
									minW='760px'>
									<Table.Header>
										<Table.Row>
											<Table.ColumnHeader>Item</Table.ColumnHeader>
											<Table.ColumnHeader>Variant</Table.ColumnHeader>
											<Table.ColumnHeader>SKU</Table.ColumnHeader>
											<Table.ColumnHeader>Barcode</Table.ColumnHeader>
											<Table.ColumnHeader textAlign='end'>Price</Table.ColumnHeader>
											<Table.ColumnHeader textAlign='end'>Qty</Table.ColumnHeader>
											<Table.ColumnHeader textAlign='end'>Total</Table.ColumnHeader>
										</Table.Row>
									</Table.Header>
									<Table.Body>
										{lines.map((l, i) => {
											const v = variantOf(l);
											const p = products.get(String(l._id || l.item || ''));
											const option = lineOptions(l) || (v ? variantLabel(v) : '') || l.variantName || '';
											const sku = l.sku || v?.sku || p?.sku || '';
											const barcode = l.barcode || v?.barcode || p?.barcode || '';
											return (
											<Table.Row key={i}>
												<Table.Cell>
													<Flex
														gap={3}
														align='center'>
														<Thumb
															src={lineImage(l, images)}
															size='48px'
														/>
														<Text
															fontSize='sm'
															lineClamp={2}>
															{l.name}
														</Text>
													</Flex>
												</Table.Cell>
												<Table.Cell
													fontSize='sm'
													color={option ? undefined : 'fg.subtle'}>
													{option || '—'}
												</Table.Cell>
												<Table.Cell
													fontSize='sm'
													fontFamily='mono'
													color={sku ? undefined : 'fg.subtle'}>
													{sku || '—'}
												</Table.Cell>
												<Table.Cell
													fontSize='sm'
													fontFamily='mono'
													color={barcode ? undefined : 'fg.subtle'}>
													{barcode || '—'}
												</Table.Cell>
												<Table.Cell
													textAlign='end'
													fontVariantNumeric='tabular-nums'>
													{money(l.unitPrice)}
												</Table.Cell>
												<Table.Cell
													textAlign='end'
													fontVariantNumeric='tabular-nums'>
													{l.qty}
												</Table.Cell>
												<Table.Cell
													textAlign='end'
													fontVariantNumeric='tabular-nums'>
													{money(l.totalPrice ?? Number(l.unitPrice) * Number(l.qty))}
												</Table.Cell>
											</Table.Row>
											);
										})}
									</Table.Body>
								</Table.Root>
							</Box>
						</Card>
						<Card title='Status'>
							<Flex
								direction='column'
								gap={3}>
								{history.map((h, i) => {
									const s = normalizeStatus(h.status);
									return (
										<Flex
											key={i}
											gap={3}
											align='flex-start'>
											<Box
												mt={1.5}
												w='10px'
												h='10px'
												rounded='full'
												flexShrink={0}
												bg={`${STATUS_TONE[s]}.solid`}
											/>
											<Box>
												<Text
													fontSize='sm'
													fontWeight={600}>
													{STATUS_LABEL[s]}
												</Text>
												<Text
													fontSize='xs'
													color='fg.muted'>
													{dmyTime(h.at || h.date || h.createdAt)}
													{h.by?.name ? ` · ${h.by.name}` : ''}
												</Text>
												{h.note && <Text fontSize='sm'>{h.note}</Text>}
											</Box>
										</Flex>
									);
								})}
							</Flex>
							{NEXT[status].length > 0 && (
								<Box
									mt={4}
									pt={4}
									borderTopWidth='1px'
									borderColor='border'>
									<Text
										fontSize='xs'
										color='fg.muted'
										mb={1}>
										Note (optional, kept with the change)
									</Text>
									<Textarea
										size='sm'
										rows={2}
										value={note}
										onChange={e => setNote(e.target.value)}
									/>
									<Flex
										gap={2}
										wrap='wrap'
										mt={3}>
										{NEXT[status].map(step => (
											<Button
												key={step.to}
												size='sm'
												variant={step.danger ? 'outline' : 'solid'}
												colorPalette={step.danger ? 'red' : undefined}
												loading={busy === step.to}
												disabled={!!busy}
												onClick={() => (step.ship ? setShip(true) : move(step.to))}>
												{step.ship && <Truck size={14} />}
												{step.label}
											</Button>
										))}
									</Flex>
								</Box>
							)}
						</Card>
					</Flex>

					<Flex
						direction='column'
						gap={5}>
						<Card title='Customer'>
							<Text fontWeight={600}>{c.name}</Text>
							{c.phone && <Text fontSize='sm'>{c.phone}</Text>}
							{o.email && (
								<Text
									fontSize='sm'
									color='fg.muted'>
									{o.email}
								</Text>
							)}
							{c.address && (
								<Text
									fontSize='sm'
									mt={2}>
									{c.address}
								</Text>
							)}
							{o.customer?._id && (
								<Button
									size='xs'
									variant='ghost'
									mt={2}
									onClick={() => router.push(`/customers/${o.customer._id}`)}>
									Open customer
								</Button>
							)}
						</Card>
						<Card title='Payment'>
							<Row label='Subtotal'>{money(o.subTotal)}</Row>
							{Number(o.discount) > 0 && <Row label={`Discount${o.couponCode ? ` (${o.couponCode})` : ''}`}>-{money(o.discount)}</Row>}
							{Number(o.shippingCharge) > 0 && <Row label='Shipping'>{money(o.shippingCharge)}</Row>}
							<Row
								label='Total'
								strong>
								{money(o.total)}
							</Row>
							<Row label='Paid'>{money(o.paidAmount)}</Row>
							<Row label='Due'>
								<Text
									as='span'
									color={Number(o.dueAmount) > 0 ? 'red.500' : undefined}>
									{money(o.dueAmount)}
								</Text>
							</Row>
							<Flex
								mt={2}
								gap={2}
								align='center'>
								<Text
									fontSize='sm'
									color='fg.muted'>
									Method
								</Text>
								<Badge variant='subtle'>{methodOf(o)}</Badge>
							</Flex>
						</Card>
						<Card title='Courier'>
							<OrderCourier
								orderId={id}
								status={status}
								fallback={cr}
							/>
						</Card>
					</Flex>
				</Grid>
					</Tabs.Content>
					<Tabs.Content value='products'>
						<ProductsTab
							lines={lines}
							ids={itemIds}
							products={products}
							images={images}
							loading={!fetched && !!itemIds.length}
							onOpen={pid => router.push(`/product-form/${pid}`)}
						/>
					</Tabs.Content>
				</ConsoleTabs>
			</Flex>

			<Dialog
				isOpen={ship}
				onClose={() => !busy && setShip(false)}
				forceModal>
				<DialogHeader
					divider
					icon={<Truck size={17} strokeWidth={1.75} />}
					description='Say who is carrying the parcel and how to track it.'>
					Ship with courier
				</DialogHeader>
				<DialogCloseButton />
				<DialogBody>
					<Flex
						direction='column'
						gap={3}>
						<Box>
							<Text
								fontSize='xs'
								color='fg.muted'
								mb={1}>
								Courier
							</Text>
							<Input
								size='sm'
								placeholder='Steadfast, Pathao, RedX…'
								value={courier}
								onChange={e => setCourier(e.target.value)}
								autoFocus
							/>
						</Box>
						<Box>
							<Text
								fontSize='xs'
								color='fg.muted'
								mb={1}>
								Tracking / consignment no
							</Text>
							<Input
								size='sm'
								value={tracking}
								onChange={e => setTracking(e.target.value)}
							/>
						</Box>
					</Flex>
				</DialogBody>
				<DialogFooter>
					<DiscardButton
						onClick={() => setShip(false)}
						disabled={!!busy}>
						Cancel
					</DiscardButton>
					<Button
						{...(styles.MODAL_BUTTON as any)}
						loading={busy === 'shipped'}
						disabled={!courier.trim()}
						onClick={() => move('shipped', { courier: courier.trim(), trackingNo: tracking.trim() })}>
						Mark shipped
					</Button>
				</DialogFooter>
			</Dialog>
		</Layout>
	);
};

export default OrderDetail;
