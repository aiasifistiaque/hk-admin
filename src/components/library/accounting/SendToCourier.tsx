'use client';

import { FC, useEffect, useRef, useState } from 'react';
import { Badge, Box, Button, Flex, Grid, Input, Link, Text, Textarea } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { Ban, ExternalLink, RefreshCw, Send, Truck } from 'lucide-react';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { styles } from '@/components/library/config';
import { toaster } from '@/components/ui/toaster';
import {
	useHkCancelDeliveryMutation,
	useHkCourierOptionsQuery,
	useHkOrderCourierQuery,
	useHkRefreshDeliveryMutation,
	useHkSendToCourierMutation,
	type HkCourierPanel,
	type HkDelivery,
} from '../store/services/hkCourierApi';
import { useSetOrderStatusMutation } from '../store/services/onlineOrdersApi';
import { money } from './productTools';

/**
 * The order page's courier part (copied from Mint's SendToCourier + DeliveryCard): the parcel that's with a courier now
 * (status, tracking, Refresh, Cancel, its updates) and Send to courier — HK's connected couriers (Settings → Couriers),
 * the customer's name / phone / address filled in, cash to collect = what's still due. Booking moves the order to Shipped.
 */

const TONE: Record<string, string> = {
	booking: 'gray',
	booked: 'blue',
	'pickup-pending': 'blue',
	'picked-up': 'cyan',
	'in-transit': 'cyan',
	'out-for-delivery': 'teal',
	delivered: 'green',
	'partly-delivered': 'green',
	'on-hold': 'orange',
	'failed-attempt': 'orange',
	returning: 'orange',
	returned: 'gray',
	cancelled: 'red',
	lost: 'red',
	error: 'red',
};
const SENDABLE = ['confirmed', 'processing', 'ready-to-ship'];
const ENDED = ['cancelled', 'returned', 'lost'];
// Couriers with no cancel in their API: cancel in their own panel, then Refresh picks it up.
const PANEL_CANCEL: Record<string, string> = { pathao: 'https://merchant.pathao.com/courier/orders' };
const errorOf = (res: any) => res?.error?.data?.message || 'Try again.';
const when = (v?: string | null) => (v ? new Date(v).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

const Field: FC<{ label: string; children: any; helper?: string }> = ({ label, children, helper }) => (
	<Box>
		<Text
			fontSize='xs'
			color='fg.muted'
			mb={1}>
			{label}
		</Text>
		{children}
		{helper && (
			<Text
				fontSize='xs'
				color='fg.subtle'
				mt={0.5}>
				{helper}
			</Text>
		)}
	</Box>
);

const norm = (v: any) => ` ${String(v || '').toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g, ' ').trim()} `;

/** The choice whose name the address mentions; the first text that names one wins, and the longest name in it. */
const pickNamed = (choices: { value: string; label: string }[] | undefined, ...texts: string[]) => {
	if (!choices?.length) return undefined;
	for (const t of texts) {
		const hay = norm(t);
		if (hay.trim() === '') continue;
		let best: { value: string; label: string } | undefined;
		for (const c of choices) {
			const name = norm(c.label);
			if (name.trim().length < 3 || !hay.includes(name)) continue;
			if (!best || name.length > norm(best.label).length) best = c;
		}
		if (best) return best;
	}
	return undefined;
};

/** A parcel: where it is, its numbers, the courier's updates. */
const ParcelView: FC<{ d: HkDelivery; onCancel: () => void }> = ({ d, onCancel }) => {
	const [refresh, refreshing] = useHkRefreshDeliveryMutation();
	const onRefresh = async () => {
		const res: any = await refresh(d._id);
		if (res.error) toaster.create({ title: 'Not refreshed', description: errorOf(res), type: 'error' });
	};
	return (
		<Box>
			<Flex
				align='center'
				gap={2}
				wrap='wrap'>
				<Text fontWeight={600}>{d.courierName}</Text>
				<Badge colorPalette={TONE[d.status] || 'gray'}>{d.statusLabel}</Badge>
			</Flex>
			{d.trackingCode && (
				<Text
					fontSize='sm'
					mt={1}
					fontFamily='mono'>
					{d.trackingCode}
				</Text>
			)}
			<Text
				fontSize='xs'
				color='fg.muted'
				mt={1}>
				Invoice {d.invoice} · Collect {money(d.cod)}
				{d.charge != null ? ` · Charge ${money(d.charge)}` : ''}
				{d.collected != null ? ` · Collected ${money(d.collected)}` : ''}
			</Text>
			{d.error && (
				<Text
					fontSize='sm'
					color='red.500'
					mt={2}>
					{d.error}
				</Text>
			)}
			<Flex
				gap={2}
				mt={3}
				wrap='wrap'>
				{d.canRefresh && (
					<Button
						size='xs'
						variant='outline'
						loading={refreshing.isLoading}
						onClick={onRefresh}>
						<RefreshCw size={13} /> Refresh
					</Button>
				)}
				{d.trackingUrl && (
					<Button
						asChild
						size='xs'
						variant='ghost'>
						<a
							href={d.trackingUrl}
							target='_blank'
							rel='noreferrer'>
							Track <ExternalLink size={12} />
						</a>
					</Button>
				)}
				{d.canCancel && (
					<Button
						size='xs'
						variant='ghost'
						colorPalette='red'
						onClick={onCancel}>
						<Ban size={13} /> Cancel parcel
					</Button>
				)}
				{!d.canCancel && PANEL_CANCEL[d.courier] && d.consignment && !ENDED.includes(d.status) && d.status !== 'delivered' && (
					<Button
						asChild
						size='xs'
						variant='ghost'
						colorPalette='red'>
						<a
							href={PANEL_CANCEL[d.courier]}
							target='_blank'
							rel='noreferrer'
							title={`${d.courierName} has no cancel in its API: cancel ${d.trackingCode || d.invoice} in its panel, then press Refresh`}>
							<Ban size={13} /> Cancel in {d.courierName} <ExternalLink size={12} />
						</a>
					</Button>
				)}
			</Flex>
			{d.events.length > 0 && (
				<Flex
					direction='column'
					gap={1.5}
					mt={3}
					pt={3}
					borderTopWidth='1px'
					borderColor='border'>
					{[...d.events]
						.reverse()
						.slice(0, 6)
						.map((e, i) => (
							<Flex
								key={i}
								gap={2}
								fontSize='xs'>
								<Text
									color='fg.muted'
									flexShrink={0}
									w='88px'>
									{when(e.at)}
								</Text>
								<Text>
									{e.message || e.label}
									{e.by ? <Text as='span' color='fg.subtle'>{` · ${e.by}`}</Text> : null}
								</Text>
							</Flex>
						))}
				</Flex>
			)}
		</Box>
	);
};

/** The Courier card's contents on an order page. */
export const OrderCourier: FC<{ orderId: string; status: string; fallback?: { name?: string; track?: string } }> = ({ orderId, status, fallback }) => {
	const router = useRouter();
	const { data, isLoading, isError } = useHkOrderCourierQuery(orderId);
	const [open, setOpen] = useState(false);
	const [cancelling, setCancelling] = useState<HkDelivery | null>(null);
	const [setStatus] = useSetOrderStatusMutation();
	const [moving, setMoving] = useState('');
	const active = data?.active || null;
	// The parcel to show: the one with a courier now, else the latest (so a cancelled one shows as Cancelled).
	const latest = active || data?.deliveries?.[0] || null;
	const older = (data?.deliveries || []).filter(d => d._id !== latest?._id);
	const cancelledParcel = !active && latest?.status === 'cancelled';
	const canSend = (SENDABLE.includes(status) || (status === 'shipped' && cancelledParcel)) && (!active || active.status === 'error');
	const moveBack = async (to: 'processing' | 'ready-to-ship') => {
		setMoving(to);
		const res: any = await setStatus({ id: orderId, status: to, note: `${latest?.courierName || 'Courier'} parcel cancelled` });
		setMoving('');
		if (res.error) return toaster.create({ title: 'Status not changed', description: errorOf(res), type: 'error' });
		toaster.create({ title: to === 'processing' ? 'Order back to Processing' : 'Order is Ready to ship', type: 'success' });
	};

	if (isLoading) return <Text fontSize='sm' color='fg.muted'>Loading…</Text>;
	return (
		<Box>
			{latest ? (
				<ParcelView
					d={latest}
					onCancel={() => setCancelling(latest)}
				/>
			) : fallback?.name || fallback?.track ? (
				<>
					<Text fontWeight={600}>{fallback.name || '—'}</Text>
					<Text
						fontSize='sm'
						color='fg.muted'>
						{fallback.track}
					</Text>
				</>
			) : (
				<Text
					fontSize='sm'
					color='fg.muted'>
					Not sent to a courier yet.
				</Text>
			)}

			{cancelledParcel && status === 'shipped' && (
				<Box
					mt={3}
					p={3}
					borderWidth='1px'
					borderColor='red.muted'
					bg='red.subtle'
					borderRadius='md'>
					<Text
						fontSize='sm'
						fontWeight={600}>
						The parcel was cancelled
					</Text>
					<Text
						fontSize='xs'
						color='fg.muted'
						mt={0.5}>
						The order is still marked Shipped. Move it back, or send it to a courier again.
					</Text>
					<Flex
						gap={2}
						mt={2}
						wrap='wrap'>
						<Button
							size='xs'
							variant='outline'
							loading={moving === 'processing'}
							disabled={!!moving}
							onClick={() => moveBack('processing')}>
							Back to Processing
						</Button>
						<Button
							size='xs'
							variant='outline'
							loading={moving === 'ready-to-ship'}
							disabled={!!moving}
							onClick={() => moveBack('ready-to-ship')}>
							Ready to ship
						</Button>
					</Flex>
				</Box>
			)}

			{!isError && canSend && (
				<Box mt={3}>
					{data?.connectedAny ? (
						<Button
							size='sm'
							onClick={() => setOpen(true)}>
							<Truck size={14} /> {latest ? 'Send again' : 'Send to courier'}
						</Button>
					) : (
						<Text
							fontSize='xs'
							color='fg.muted'>
							Connect Steadfast, Pathao or RedX to send from here.{' '}
							<Link
								color='fg'
								onClick={() => router.push('/couriers')}>
								Couriers
							</Link>
						</Text>
					)}
				</Box>
			)}
			{status === 'pending' && data?.connectedAny && !active && (
				<Text
					fontSize='xs'
					color='fg.muted'
					mt={2}>
					Confirm the order first, then send it to a courier.
				</Text>
			)}

			{older.length > 0 && (
				<Box
					mt={3}
					pt={3}
					borderTopWidth='1px'
					borderColor='border'>
					<Text
						fontSize='xs'
						color='fg.muted'
						mb={1}>
						Earlier parcels
					</Text>
					{older.map(d => (
						<Text
							key={d._id}
							fontSize='xs'>
							{d.courierName} · {d.invoice} · {d.statusLabel}
							{d.trackingCode ? ` · ${d.trackingCode}` : ''}
						</Text>
					))}
				</Box>
			)}

			{open && data && (
				<SendDialog
					orderId={orderId}
					panel={data}
					onClose={() => setOpen(false)}
				/>
			)}
			{cancelling && (
				<CancelDialog
					d={cancelling}
					onClose={() => setCancelling(null)}
				/>
			)}
		</Box>
	);
};

const CancelDialog: FC<{ d: HkDelivery; onClose: () => void }> = ({ d, onClose }) => {
	const [reason, setReason] = useState('');
	const [cancel, cancelling] = useHkCancelDeliveryMutation();
	const onConfirm = async () => {
		const res: any = await cancel({ id: d._id, reason: reason.trim() });
		if (res.error) return toaster.create({ title: 'Not cancelled', description: errorOf(res), type: 'error' });
		toaster.create({ title: 'Parcel cancelled', type: 'success' });
		onClose();
	};
	return (
		<Dialog
			isOpen
			onClose={() => !cancelling.isLoading && onClose()}
			forceModal>
			<DialogHeader
				divider
				icon={<Ban size={17} strokeWidth={1.75} />}
				description={`Asks ${d.courierName} to cancel ${d.trackingCode || d.invoice}. The order keeps its status — change it yourself if needed.`}>
				Cancel parcel
			</DialogHeader>
			<DialogCloseButton />
			<DialogBody>
				<Field label='Reason'>
					<Input
						size='sm'
						value={reason}
						placeholder='Customer changed their mind'
						onChange={e => setReason(e.target.value)}
						autoFocus
					/>
				</Field>
			</DialogBody>
			<DialogFooter>
				<DiscardButton
					onClick={onClose}
					disabled={cancelling.isLoading}>
					Keep it
				</DiscardButton>
				<Button
					{...(styles.MODAL_BUTTON as any)}
					colorPalette='red'
					loading={cancelling.isLoading}
					onClick={onConfirm}>
					Cancel parcel
				</Button>
			</DialogFooter>
		</Dialog>
	);
};

const SendDialog: FC<{ orderId: string; panel: HkCourierPanel; onClose: () => void }> = ({ orderId, panel, onClose }) => {
	const p = panel.prefill;
	const [courier, setCourier] = useState(panel.active?.status === 'error' ? panel.active.courier : p.courier);
	const [r, setR] = useState<Record<string, string>>({ ...p.recipient });
	const [cod, setCod] = useState(String(p.cod));
	const [weight, setWeight] = useState(String(p.weight));
	const [items, setItems] = useState(String(p.items));
	const [note, setNote] = useState('');
	const [opt, setOpt] = useState<Record<string, string>>({});
	const [confirmNotBooked, setConfirmNotBooked] = useState(false);
	const [send, sending] = useHkSendToCourierMutation();
	const chosen = panel.couriers.find(c => c.id === courier);

	useEffect(() => {
		setWeight(String(Number(chosen?.settings?.defaultWeight) || p.weight));
		setOpt(chosen?.settings?.store ? { store: String(chosen.settings.store) } : {});
	}, [courier]); // eslint-disable-line react-hooks/exhaustive-deps

	const isPathao = courier === 'pathao';
	const isRedx = courier === 'redx';
	const cities = useHkCourierOptionsQuery({ id: 'pathao', what: 'cities' }, { skip: !isPathao });
	const zones = useHkCourierOptionsQuery({ id: 'pathao', what: 'zones', parent: opt.city }, { skip: !isPathao || !opt.city });
	const areas = useHkCourierOptionsQuery({ id: 'pathao', what: 'areas', parent: opt.zone }, { skip: !isPathao || !opt.zone });
	const [redxQ, setRedxQ] = useState(p.recipient.city || '');
	const redxAreas = useHkCourierOptionsQuery({ id: 'redx', what: 'areas', parent: redxQ.trim() }, { skip: !isRedx || redxQ.trim().length < 3 });

	const uncertain = !!panel.active?.uncertain && panel.active.courier === courier;

	// City, zone and area are filled from the order's address, one level at a time, unless the person already chose.
	const touched = useRef<Record<string, boolean>>({});
	const place = [r.area, r.address, r.city].filter(Boolean).join(' ');
	const choose = (k: string, v: string, reset: string[] = []) => {
		touched.current[k] = true;
		reset.forEach(x => (touched.current[x] = false));
		setOpt(o => ({ ...o, [k]: v, ...Object.fromEntries(reset.map(x => [x, ''])) }));
	};
	useEffect(() => {
		touched.current = {};
	}, [courier]);
	useEffect(() => {
		if (!isPathao || opt.city || touched.current.city) return;
		const c = pickNamed(cities.data?.choices, r.city || '', place);
		if (c) setOpt(o => (o.city ? o : { ...o, city: c.value }));
	}, [isPathao, cities.data, opt.city]); // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => {
		if (!isPathao || !opt.city || opt.zone || touched.current.zone) return;
		const z = pickNamed(zones.currentData?.choices, place);
		if (z) setOpt(o => (o.zone ? o : { ...o, zone: z.value }));
	}, [isPathao, zones.currentData, opt.city, opt.zone]); // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => {
		if (!isPathao || !opt.zone || opt.area || touched.current.area) return;
		const a = pickNamed(areas.currentData?.choices, place);
		if (a) setOpt(o => (o.area ? o : { ...o, area: a.value }));
	}, [isPathao, areas.currentData, opt.zone, opt.area]); // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => {
		if (!isRedx || opt.area || touched.current.area) return;
		const list = redxAreas.currentData?.choices || [];
		const a = pickNamed(list, place) || (list.length === 1 ? list[0] : undefined);
		if (a) setOpt(o => (o.area ? o : { ...o, area: a.value, areaName: String(a.label || '') }));
	}, [isRedx, redxAreas.currentData, opt.area]); // eslint-disable-line react-hooks/exhaustive-deps
	const set = (k: string) => (e: any) => setR(x => ({ ...x, [k]: e.target.value }));

	const onSend = async () => {
		const res: any = await send({
			id: orderId,
			courier,
			recipient: r,
			cod: cod === '' ? undefined : Number(cod),
			weight: weight === '' ? undefined : Number(weight),
			items: items === '' ? undefined : Number(items),
			note,
			options: opt,
			...(uncertain ? { confirmNotBooked } : {}),
		});
		if (res.error) return toaster.create({ title: 'Not sent', description: errorOf(res), type: 'error' });
		const d = res.data?.active;
		toaster.create({ title: `Sent to ${d?.courierName || chosen?.name}`, description: d?.trackingCode ? `Tracking ${d.trackingCode}` : undefined, type: 'success' });
		onClose();
	};

	return (
		<Dialog
			isOpen
			onClose={() => !sending.isLoading && onClose()}>
			<DialogHeader
				divider
				icon={<Send size={17} strokeWidth={1.75} />}
				description={`Order ${panel.order.invoice} — books the parcel with the courier and marks the order shipped.`}>
				Send to courier
			</DialogHeader>
			<DialogCloseButton />
			<DialogBody>
				<Flex
					direction='column'
					gap={4}>
					<Field label='Courier'>
						<Dropdown
							size='sm'
							value={courier}
							onChange={setCourier}
							items={panel.couriers.map(c => ({ value: c.id, label: `${c.name}${c.mode === 'test' ? ' (test account)' : ''}` }))}
						/>
					</Field>
					{chosen && chosen.stores.length > 1 && (
						<Field label='Pickup store'>
							<Dropdown
								size='sm'
								value={opt.store || ''}
								onChange={v => setOpt(o => ({ ...o, store: v }))}
								items={chosen.stores}
							/>
						</Field>
					)}

					<Grid
						templateColumns={{ base: '1fr', md: '1fr 1fr' }}
						gap={3}>
						<Field label='Name'>
							<Input
								size='sm'
								value={r.name || ''}
								onChange={set('name')}
							/>
						</Field>
						<Field label='Mobile'>
							<Input
								size='sm'
								value={r.phone || ''}
								placeholder='01XXXXXXXXX'
								onChange={set('phone')}
							/>
						</Field>
					</Grid>
					<Field label='Address'>
						<Textarea
							size='sm'
							rows={2}
							value={r.address || ''}
							onChange={set('address')}
						/>
					</Field>

					{isPathao && (
						<Grid
							templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
							gap={3}>
							<Field label='City'>
								<Dropdown
									size='sm'
									value={opt.city || ''}
									onChange={v => choose('city', v, ['zone', 'area'])}
									items={cities.data?.choices || []}
									placeholder={cities.isFetching ? 'Loading…' : 'Choose'}
								/>
							</Field>
							<Field label='Zone'>
								<Dropdown
									size='sm'
									value={opt.zone || ''}
									onChange={v => choose('zone', v, ['area'])}
									items={zones.data?.choices || []}
									placeholder={!opt.city ? 'City first' : zones.isFetching ? 'Loading…' : 'Choose'}
								/>
							</Field>
							<Field label='Area (optional)'>
								<Dropdown
									size='sm'
									value={opt.area || ''}
									onChange={v => choose('area', v)}
									items={areas.data?.choices || []}
									placeholder={!opt.zone ? 'Zone first' : areas.isFetching ? 'Loading…' : 'Choose'}
								/>
							</Field>
						</Grid>
					)}
					{isRedx && (
						<Grid
							templateColumns={{ base: '1fr', md: '1fr 1fr' }}
							gap={3}>
							<Field
								label='District or post code'
								helper='Narrows the list of RedX areas.'>
								<Input
									size='sm'
									value={redxQ}
									placeholder='Dhaka or 1209'
									onChange={e => setRedxQ(e.target.value)}
								/>
							</Field>
							<Field label='Delivery area'>
								<Dropdown
									size='sm'
									value={opt.area || ''}
									onChange={v => {
										const label = (redxAreas.data?.choices || []).find(c => c.value === v)?.label;
										touched.current.area = true;
										setOpt(o => ({ ...o, area: v, areaName: String(label || '') }));
									}}
									items={redxAreas.data?.choices || []}
									placeholder={redxQ.trim().length < 3 ? 'Type a district first' : redxAreas.isFetching ? 'Loading…' : 'Choose'}
								/>
							</Field>
						</Grid>
					)}

					<Grid
						templateColumns='repeat(3, 1fr)'
						gap={3}>
						<Field
							label='Cash to collect'
							helper={`Due ${money(p.maxCod)}`}>
							<Input
								size='sm'
								type='number'
								value={cod}
								onChange={e => setCod(e.target.value)}
							/>
						</Field>
						<Field label='Weight (kg)'>
							<Input
								size='sm'
								type='number'
								step='0.1'
								value={weight}
								onChange={e => setWeight(e.target.value)}
							/>
						</Field>
						<Field label='Items'>
							<Input
								size='sm'
								type='number'
								value={items}
								onChange={e => setItems(e.target.value)}
							/>
						</Field>
					</Grid>
					<Field label='Note for the rider'>
						<Input
							size='sm'
							value={note}
							placeholder='Call before delivery'
							onChange={e => setNote(e.target.value)}
						/>
					</Field>

					{uncertain && (
						<Box
							p={3}
							rounded='md'
							bg='orange.50'
							_dark={{ bg: 'orange.950' }}>
							<Text
								fontSize='sm'
								mb={2}>
								{chosen?.name} didn&apos;t answer last time — it may have booked {panel.active?.invoice} already. Check its panel first.
							</Text>
							<label style={{ display: 'flex', gap: 8, fontSize: 13, alignItems: 'center' }}>
								<input
									type='checkbox'
									checked={confirmNotBooked}
									onChange={e => setConfirmNotBooked(e.target.checked)}
								/>
								I checked — it isn&apos;t there
							</label>
						</Box>
					)}
				</Flex>
			</DialogBody>
			<DialogFooter>
				<DiscardButton
					onClick={onClose}
					disabled={sending.isLoading}>
					Cancel
				</DiscardButton>
				<Button
					{...(styles.MODAL_BUTTON as any)}
					loading={sending.isLoading}
					disabled={!courier || (uncertain && !confirmNotBooked)}
					onClick={onSend}>
					Send to {chosen?.name || 'courier'}
				</Button>
			</DialogFooter>
		</Dialog>
	);
};

export default OrderCourier;
