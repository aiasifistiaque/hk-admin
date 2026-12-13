'use client';

import { FC, useEffect, useRef, useState } from 'react';
import { Box, Flex, Input, Spinner, Text } from '@chakra-ui/react';
import { useGetAccountingLinesQuery, type AccLine } from '../store/services/accountingApi';
import { useGetOrderImagesQuery } from '../store/services/onlineOrdersApi';

/**
 * The product picker of the Make Sale / Make Purchase worksheet: type a name, barcode or SKU and pick one row of
 * GET /api/accounting/lines — an item, or one variant of it, with its price and the stock of the chosen warehouse.
 */
const LinePicker: FC<{ kind: 'sale' | 'purchase'; warehouse?: string; value: string; onPick: (line: AccLine) => void; onClear: () => void }> = ({
	kind,
	warehouse,
	value,
	onPick,
	onClear,
}) => {
	const [text, setText] = useState('');
	const [term, setTerm] = useState('');
	const [open, setOpen] = useState(false);
	const box = useRef<HTMLDivElement>(null);
	// The list is fixed to the screen at the input's corner: the worksheet's table scrolls sideways and would clip it.
	const [at, setAt] = useState({ top: 0, left: 0, width: 320 });

	// A debounce, so one request goes out once typing pauses.
	useEffect(() => {
		const t = setTimeout(() => setTerm(text.trim()), 250);
		return () => clearTimeout(t);
	}, [text]);
	useEffect(() => {
		const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
		document.addEventListener('mousedown', away);
		return () => document.removeEventListener('mousedown', away);
	}, []);

	const { data, isFetching } = useGetAccountingLinesQuery({ kind, warehouse, search: term }, { skip: !open });
	const rows = data?.doc || [];
	// The variant's picture (else the product's) for each row on screen.
	const itemIds = [...new Set(rows.map(r => r.item).filter(Boolean))].sort();
	const images = useGetOrderImagesQuery(itemIds, { skip: !itemIds.length }).data || {};

	return (
		<Box
			ref={box}
			position='relative'>
			<Input
				size='sm'
				placeholder='Search Product'
				value={open ? text : value || text}
				onFocus={() => {
					const r = box.current?.getBoundingClientRect();
					if (r) setAt({ top: r.bottom + 4, left: r.left, width: Math.max(r.width, 340) });
					setOpen(true);
					setText('');
				}}
				onChange={e => {
					setText(e.target.value);
					if (!e.target.value && value) onClear();
				}}
			/>
			{open && (
				<Box
					position='fixed'
					zIndex={1500}
					style={{ top: at.top, left: at.left, width: at.width }}
					maxH='280px'
					overflowY='auto'
					bg='bg'
					borderWidth='1px'
					borderColor='border.muted'
					borderRadius='md'
					boxShadow='md'>
					{isFetching && !rows.length ? (
						<Flex
							p={3}
							justify='center'>
							<Spinner size='sm' />
						</Flex>
					) : !rows.length ? (
						<Text
							p={3}
							fontSize='sm'
							color='fg.muted'>
							No product found
						</Text>
					) : (
						rows.map(r => (
							<Flex
								key={r.key}
								px={3}
								py={2}
								gap={3}
								align='center'
								justify='space-between'
								cursor='pointer'
								_hover={{ bg: 'bg.subtle' }}
								onMouseDown={e => {
									e.preventDefault();
									onPick(r);
									setOpen(false);
									setText('');
								}}>
								<Box
									w='36px'
									h='36px'
									flexShrink={0}
									rounded='sm'
									bg='bg.muted'
									overflow='hidden'>
									{(images[`${r.item}:${r.variantId}`] || images[r.item]) && (
										// eslint-disable-next-line @next/next/no-img-element
										<img
											src={images[`${r.item}:${r.variantId}`] || images[r.item]}
											alt=''
											style={{ width: '100%', height: '100%', objectFit: 'cover' }}
										/>
									)}
								</Box>
								<Box
									minW={0}
									flex='1'>
									<Text
										fontSize='sm'
										fontWeight={500}
										truncate>
										{r.name}
										{r.variantName ? ` — ${r.variantName}` : ''}
									</Text>
									<Text
										fontSize='xs'
										color='fg.muted'
										truncate>
										{[r.barcode, r.sku].filter(Boolean).join(' · ') || '—'}
									</Text>
								</Box>
								<Box
									textAlign='right'
									flexShrink={0}>
									<Text
										fontSize='sm'
										fontVariantNumeric='tabular-nums'>
										{kind === 'sale' && r.salePrice != null ? (
											<>
												<Text as='span' color='fg.muted' textDecoration='line-through' mr={1.5}>{r.price}</Text>
												{r.salePrice}
											</>
										) : kind === 'sale' ? r.price : r.buyPrice}
									</Text>
									<Text
										fontSize='xs'
										color={r.inStock > 0 ? 'fg.muted' : 'red.500'}>
										{r.inStock} in stock
									</Text>
								</Box>
							</Flex>
						))
					)}
				</Box>
			)}
		</Box>
	);
};

export default LinePicker;
