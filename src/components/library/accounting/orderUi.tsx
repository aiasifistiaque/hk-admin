'use client';

import { FC } from 'react';
import { Badge, Box, Flex, Image, Text } from '@chakra-ui/react';
import { STATUS_LABEL, STATUS_TONE, normalizeStatus } from '../store/services/onlineOrdersApi';

/** Pieces the online orders list and detail page share. */

export const StatusBadge: FC<{ status: any }> = ({ status }) => {
	const s = normalizeStatus(status);
	return (
		<Badge
			colorPalette={STATUS_TONE[s]}
			variant='subtle'
			px={2}
			whiteSpace='nowrap'>
			{STATUS_LABEL[s]}
		</Badge>
	);
};

export const dmy = (v?: string) => {
	if (!v) return '';
	const d = new Date(v);
	return Number.isNaN(d.getTime()) ? '' : `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

export const dmyTime = (v?: string) => {
	if (!v) return '';
	const d = new Date(v);
	if (Number.isNaN(d.getTime())) return '';
	return `${dmy(v)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const customerOf = (o: any) => ({
	name: o?.customerName || o?.customer?.name || o?.shippingAddress?.name || 'Guest',
	phone: o?.phone || o?.customer?.phone || o?.shippingAddress?.phone || '',
	address: o?.address || [o?.shippingAddress?.line1, o?.shippingAddress?.city, o?.shippingAddress?.zip].filter(Boolean).join(', '),
});

export const sourceOf = (o: any) => o?.source || (o?.addedBy ? 'offline' : 'website');

export const methodOf = (o: any) => {
	const m = o?.paymentMethod;
	if (!m || String(m).toLowerCase() === 'cod') return 'Cash on delivery';
	return o?.account?.name || (typeof m === 'object' ? m.name : /^[a-f0-9]{24}$/.test(String(m)) ? 'Paid' : String(m));
};

export const courierOf = (o: any) => {
	const c = o?.courier;
	const name = typeof c === 'object' ? c?.name || c?.provider : c;
	const track = o?.trackingNo || o?.trackingId || o?.consignmentId || o?.tracking || (typeof c === 'object' ? c?.trackingId || c?.consignmentId : '');
	return { name: name || '', track: track || '' };
};

/** The picture for an order line: its variant's, else the product's. */
export const lineImage = (line: any, images: Record<string, string> = {}) =>
	line?.image || images[`${line?._id}:${line?.variantId}`] || images[String(line?._id)] || images[String(line?.item)] || '';

export const lineOptions = (line: any) => [line?.selectedColor || line?.color, line?.selectedSize || line?.size].filter(Boolean).join(' / ');

export const Thumb: FC<{ src?: string; qty?: number; size?: string }> = ({ src, qty, size = '40px' }) => (
	<Box
		position='relative'
		w={size}
		h={size}
		flexShrink={0}>
		<Box
			w='full'
			h='full'
			rounded='md'
			overflow='hidden'
			bg='bg.muted'
			borderWidth='1px'
			borderColor='border'>
			{src ? (
				<Image
					src={src}
					alt=''
					w='full'
					h='full'
					objectFit='cover'
				/>
			) : null}
		</Box>
		{qty && qty > 1 ? (
			<Flex
				position='absolute'
				top='-6px'
				right='-6px'
				minW='18px'
				h='18px'
				px={1}
				align='center'
				justify='center'
				rounded='full'
				bg='fg'
				color='bg'
				fontSize='10px'
				fontWeight={600}>
				{qty}
			</Flex>
		) : null}
	</Box>
);

export const LineText: FC<{ line: any }> = ({ line }) => (
	<Box minW={0}>
		<Text
			fontSize='sm'
			lineClamp={2}>
			{line?.name}
		</Text>
		<Text
			fontSize='xs'
			color='fg.muted'>
			{[lineOptions(line), line?.qty === undefined ? '' : `Qty ${line.qty}`].filter(Boolean).join(' · ')}
		</Text>
	</Box>
);
