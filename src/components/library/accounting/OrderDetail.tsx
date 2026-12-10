'use client';

import { FC, useState } from 'react';
import { Badge, Box, Button, Flex, Grid, Input, Table, Text, Textarea } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { Printer, Truck } from 'lucide-react';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton, Layout } from '@/components/library';
import { styles } from '@/components/library/config';
import { useGetByIdQuery } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { STATUS_LABEL, STATUS_TONE, normalizeStatus, useGetOrderImagesQuery, useSetOrderStatusMutation, type OrderStatus } from '../store/services/onlineOrdersApi';
import { LineText, StatusBadge, Thumb, courierOf, customerOf, dmyTime, lineImage, methodOf, sourceOf } from './orderUi';
import { fetchPdf, type PdfSize } from './pdf';
import { money } from './productTools';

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
		{ to: 'shipped', label: 'Ship with courier', ship: true },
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

const OrderDetail: FC<{ id: string }> = ({ id }) => {
	const router = useRouter();
	const order = useGetByIdQuery({ path: 'sales', id }) as any;
	const o = order.data;
	const lines: any[] = o?.items || [];
	const itemIds = [...new Set(lines.map(l => String(l._id || l.item || '')).filter(Boolean))].sort();
	const images = useGetOrderImagesQuery(itemIds, { skip: !itemIds.length }).data || {};
	const [setStatus] = useSetOrderStatusMutation();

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

	const move = async (to: OrderStatus, extra: { courier?: string; trackingId?: string } = {}) => {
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
									minW='420px'>
									<Table.Header>
										<Table.Row>
											<Table.ColumnHeader>Item</Table.ColumnHeader>
											<Table.ColumnHeader textAlign='end'>Price</Table.ColumnHeader>
											<Table.ColumnHeader textAlign='end'>Qty</Table.ColumnHeader>
											<Table.ColumnHeader textAlign='end'>Total</Table.ColumnHeader>
										</Table.Row>
									</Table.Header>
									<Table.Body>
										{lines.map((l, i) => (
											<Table.Row key={i}>
												<Table.Cell>
													<Flex
														gap={3}
														align='center'>
														<Thumb
															src={lineImage(l, images)}
															size='48px'
														/>
														<LineText line={{ ...l, qty: undefined }} />
													</Flex>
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
										))}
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
							{cr.name || cr.track ? (
								<>
									<Text fontWeight={600}>{cr.name || '—'}</Text>
									<Text
										fontSize='sm'
										color='fg.muted'>
										{cr.track}
									</Text>
								</>
							) : (
								<Text
									fontSize='sm'
									color='fg.muted'>
									Not shipped yet.
								</Text>
							)}
						</Card>
					</Flex>
				</Grid>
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
						onClick={() => move('shipped', { courier: courier.trim(), trackingId: tracking.trim() })}>
						Mark shipped
					</Button>
				</DialogFooter>
			</Dialog>
		</Layout>
	);
};

export default OrderDetail;
