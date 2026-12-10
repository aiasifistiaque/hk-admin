'use client';

import { FC, useEffect, useRef, useState } from 'react';
import { Box, Flex, Input, Spinner, Text } from '@chakra-ui/react';
import { useGetAccountingLinesQuery, type AccLine } from '../store/services/accountingApi';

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

	return (
		<Box
			ref={box}
			position='relative'>
			<Input
				size='sm'
				placeholder='Search Product'
				value={open ? text : value || text}
				onFocus={() => {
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
					position='absolute'
					zIndex={20}
					top='100%'
					left={0}
					right={0}
					minW='320px'
					mt={1}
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
								<Box minW={0}>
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
										{kind === 'sale' ? r.price : r.buyPrice}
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
