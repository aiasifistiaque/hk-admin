'use client';

import { FC, KeyboardEvent, useEffect, useState } from 'react';
import { Box, Button, Flex, Input, Switch, Text } from '@chakra-ui/react';
import { ImageIcon, Plus, Trash2, X } from 'lucide-react';
import { useUpdateByIdMutation } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { cleanValues, normaliseAttributes, ProductAttribute } from './productAttributes';

/**
 * Settings → Product Attributes: the attributes products build their variants from (Colour, Size, …) and their
 * values, plus which one attribute has its own images per value. Saves `productAttributes.list` on the settings
 * document; the backend replaces the list as a whole.
 */
type Row = ProductAttribute & { draft: string };

const toRows = (list: ProductAttribute[]): Row[] => list.map(a => ({ ...a, draft: '' }));

const ProductAttributesTab: FC<{ doc: any; busy?: boolean }> = ({ doc, busy }) => {
	const [rows, setRows] = useState<Row[]>([]);
	const [update, { isLoading }] = useUpdateByIdMutation();

	useEffect(() => {
		if (!doc) return;
		const saved = normaliseAttributes(doc.productAttributes?.list);
		setRows(toRows(saved.length ? saved : [
			{ name: 'Colour', values: [], ownImages: true },
			{ name: 'Size', values: [], ownImages: false },
		]));
	}, [doc]);

	const patch = (i: number, p: Partial<Row>) => setRows(r => r.map((x, j) => (j === i ? { ...x, ...p } : x)));

	// Typing "Red, Blue" and Enter (or a comma) adds each value; Backspace in an empty box takes the last one off.
	const addDraft = (i: number) => {
		const row = rows[i];
		const added = row.draft.split(',').map(s => s.trim()).filter(Boolean);
		if (added.length) patch(i, { values: cleanValues([...row.values, ...added]), draft: '' });
	};
	const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter' || e.key === ',') {
			e.preventDefault();
			addDraft(i);
		} else if (e.key === 'Backspace' && !rows[i].draft && rows[i].values.length) {
			patch(i, { values: rows[i].values.slice(0, -1) });
		}
	};

	const names = rows.map(r => r.name.trim().toLowerCase()).filter(Boolean);
	const duplicate = names.find((n, i) => names.indexOf(n) !== i);

	const save = async () => {
		if (duplicate) return;
		// Keep a value still typed in a box but not yet added.
		const list = rows
			.map(r => ({
				name: r.name.trim(),
				values: cleanValues([...r.values, ...r.draft.split(',')]),
				ownImages: !!r.ownImages,
			}))
			.filter(r => r.name);
		const res: any = await update({ path: 'accounting-settings', id: doc?._id || 'one', body: { productAttributes: { list } } });
		if (res?.error) toaster.create({ type: 'error', title: res.error?.data?.message || 'Couldn’t save' });
		else toaster.create({ type: 'success', title: 'Product attributes saved' });
	};

	return (
		<Flex direction='column' gap={4} maxW='760px' opacity={busy ? 0.6 : 1}>
			<Box>
				<Text fontSize='sm' fontWeight={500}>Product attributes</Text>
				<Text fontSize='xs' color='fg.muted'>
					The options products come in. A product with variants picks its attributes and values from this list. Turn on
					Own images for the attribute whose values look different (usually Colour): on each product you then add
					pictures once per value, and every size of that colour uses them.
				</Text>
			</Box>

			<Flex direction='column' gap={3}>
				{rows.map((r, i) => (
					<Box key={i} borderWidth='1px' borderColor='border.muted' rounded='md' p={3}>
						<Flex gap={3} align='center' wrap='wrap'>
							<Input
								size='sm'
								maxW='200px'
								placeholder='Attribute (Colour)'
								value={r.name}
								aria-label='Attribute name'
								onChange={e => patch(i, { name: e.target.value })}
							/>
							<Switch.Root
								size='sm'
								checked={r.ownImages}
								disabled={!r.name.trim()}
								onCheckedChange={e => setRows(all => all.map((x, j) => ({ ...x, ownImages: j === i ? !!e.checked : e.checked ? false : x.ownImages })))}>
								<Switch.HiddenInput aria-label={`Own images per ${r.name || 'value'}`} />
								<Switch.Control />
								<Switch.Label whiteSpace='nowrap'>
									<Flex align='center' gap={1}><ImageIcon size={13} /> Own images</Flex>
								</Switch.Label>
							</Switch.Root>
							<Box flex={1} />
							<Button size='sm' variant='ghost' colorPalette='red' aria-label='Remove attribute' onClick={() => setRows(all => all.filter((_, j) => j !== i))}>
								<Trash2 size={15} />
							</Button>
						</Flex>
						<Flex mt={3} gap={1.5} wrap='wrap' align='center' borderWidth='1px' borderColor='border' rounded='md' px={2} py={1.5} minH='36px'>
							{r.values.map(v => (
								<Flex key={v} align='center' gap={1} bg='bg.muted' rounded='sm' pl={2} pr={1} py={0.5} fontSize='xs'>
									{v}
									<Box
										as='button'
										aria-label={`Remove ${v}`}
										color='fg.muted'
										_hover={{ color: 'fg' }}
										onClick={() => patch(i, { values: r.values.filter(x => x !== v) })}>
										<X size={12} />
									</Box>
								</Flex>
							))}
							<Input
								size='xs'
								variant='flushed'
								border='none'
								flex={1}
								minW='160px'
								placeholder={r.values.length ? 'Add a value' : 'Values: type and press Enter (Red, Blue, Green)'}
								value={r.draft}
								aria-label={`${r.name || 'Attribute'} values`}
								onChange={e => patch(i, { draft: e.target.value })}
								onKeyDown={e => onKey(i, e)}
								onBlur={() => addDraft(i)}
							/>
						</Flex>
						{r.ownImages && (
							<Text mt={2} fontSize='xs' color='fg.muted'>
								Products get an image box for each {r.name.trim() || 'value'}.
							</Text>
						)}
					</Box>
				))}
			</Flex>

			{duplicate && <Text fontSize='xs' color='fg.error'>Two attributes are both called “{duplicate}”. Give each its own name.</Text>}

			<Flex gap={2}>
				<Button size='sm' variant='outline' onClick={() => setRows(r => [...r, { name: '', values: [], ownImages: false, draft: '' }])}>
					<Plus size={14} /> Add attribute
				</Button>
				<Button size='sm' onClick={save} loading={isLoading} disabled={!doc || !!duplicate}>
					Save Product Attributes
				</Button>
			</Flex>
			<Text fontSize='xs' color='fg.muted'>
				Changing a name or taking a value off here doesn’t change products already saved; they keep their variants.
			</Text>
		</Flex>
	);
};

export default ProductAttributesTab;
