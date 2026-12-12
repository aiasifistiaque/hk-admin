'use client';

import { FC, KeyboardEvent, useEffect, useState } from 'react';
import { Box, Button, Flex, Input, Switch, Text } from '@chakra-ui/react';
import { ImageIcon, Pin, Plus, Trash2, X } from 'lucide-react';
import { toaster } from '@/components/ui/toaster';
import { cleanValues, normaliseAttributes, ProductAttribute, useProductAttributes, useSaveProductAttributes } from './productAttributes';

/**
 * Tools → Product Settings → Product attributes: the attributes products build their variants from (Colour, Size, …)
 * and their values, which ones a new product starts with (Default), and which one attribute has its own images per
 * value. Saves `productAttributes.list` on the settings document; the backend replaces the list as a whole.
 */
type Row = ProductAttribute & { draft: string };

const toRows = (list: ProductAttribute[]): Row[] => list.map(a => ({ ...a, draft: '' }));

const STARTER: ProductAttribute[] = [
	{ name: 'Colour', values: [], ownImages: true, isDefault: true },
	{ name: 'Size', values: [], ownImages: false, isDefault: true },
];

const Toggle: FC<{ label: string; icon: any; checked: boolean; disabled?: boolean; aria: string; onChange: (v: boolean) => void }> = ({
	label,
	icon,
	checked,
	disabled,
	aria,
	onChange,
}) => (
	<Switch.Root
		size='sm'
		checked={checked}
		disabled={disabled}
		onCheckedChange={e => onChange(!!e.checked)}>
		<Switch.HiddenInput aria-label={aria} />
		<Switch.Control />
		<Switch.Label whiteSpace='nowrap'>
			<Flex
				align='center'
				gap={1}>
				{icon} {label}
			</Flex>
		</Switch.Label>
	</Switch.Root>
);

const ProductAttributesEditor: FC = () => {
	const { doc, isFetching } = useProductAttributes();
	const { save: persist, saving } = useSaveProductAttributes(doc);
	const [rows, setRows] = useState<Row[]>([]);
	const [dirty, setDirty] = useState(false);

	useEffect(() => {
		if (!doc) return;
		const saved = normaliseAttributes(doc.productAttributes?.list);
		setRows(toRows(saved.length ? saved : STARTER));
		setDirty(false);
	}, [doc]);

	const edit = (fn: (r: Row[]) => Row[]) => {
		setDirty(true);
		setRows(fn);
	};
	const patch = (i: number, p: Partial<Row>) => edit(r => r.map((x, j) => (j === i ? { ...x, ...p } : x)));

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
			.map(r => ({ name: r.name.trim(), values: cleanValues([...r.values, ...r.draft.split(',')]), ownImages: !!r.ownImages, isDefault: !!r.isDefault }))
			.filter(r => r.name);
		const error = await persist(list);
		if (error) toaster.create({ type: 'error', title: error });
		else {
			setDirty(false);
			toaster.create({ type: 'success', title: 'Product attributes saved' });
		}
	};

	return (
		<Flex
			direction='column'
			gap={4}
			maxW='820px'
			opacity={isFetching && !rows.length ? 0.6 : 1}>
			<Box>
				<Text
					fontSize='md'
					fontWeight={600}>
					Product attributes
				</Text>
				<Text
					fontSize='sm'
					color='fg.muted'>
					The options products come in. A product with variants picks its attributes and values from this list.
				</Text>
				<Flex
					mt={2}
					direction='column'
					gap={1}
					fontSize='xs'
					color='fg.muted'>
					<Text>
						<Pin
							size={12}
							style={{ display: 'inline', verticalAlign: '-1px', marginRight: 4 }}
						/>
						<b>Default</b>: a new product with variants starts with this attribute already added. It can be removed there, and the
others added.
					</Text>
					<Text>
						<ImageIcon
							size={12}
							style={{ display: 'inline', verticalAlign: '-1px', marginRight: 4 }}
						/>
						<b>Own images</b>: each value has its own pictures (usually Colour). Add them once per value on a product; every size
of that colour uses them.
					</Text>
				</Flex>
			</Box>

			<Flex
				direction='column'
				gap={3}>
				{rows.map((r, i) => (
					<Box
						key={i}
						borderWidth='1px'
						borderColor='border.muted'
						rounded='md'
						p={3}>
						<Flex
							gap={4}
							align='center'
							wrap='wrap'>
							<Input
								size='sm'
								maxW='200px'
								placeholder='Attribute (Colour)'
								value={r.name}
								aria-label='Attribute name'
								onChange={e => patch(i, { name: e.target.value })}
							/>
							<Toggle
								label='Default'
								icon={<Pin size={13} />}
								aria={`${r.name || 'Attribute'} is a default attribute`}
								checked={r.isDefault}
								disabled={!r.name.trim()}
								onChange={v => patch(i, { isDefault: v })}
							/>
							<Toggle
								label='Own images'
								icon={<ImageIcon size={13} />}
								aria={`Own images per ${r.name || 'value'}`}
								checked={r.ownImages}
								disabled={!r.name.trim()}
								onChange={v => edit(all => all.map((x, j) => ({ ...x, ownImages: j === i ? v : v ? false : x.ownImages })))}
							/>
							<Box flex={1} />
							<Button
								size='sm'
								variant='ghost'
								colorPalette='red'
								aria-label={`Remove ${r.name || 'attribute'}`}
								onClick={() => edit(all => all.filter((_, j) => j !== i))}>
								<Trash2 size={15} />
							</Button>
						</Flex>
						<Flex
							mt={3}
							gap={1.5}
							wrap='wrap'
							align='center'
							borderWidth='1px'
							borderColor='border'
							rounded='md'
							px={2}
							py={1.5}
							minH='36px'>
							{r.values.map(v => (
								<Flex
									key={v}
									align='center'
									gap={1}
									bg='bg.muted'
									rounded='sm'
									pl={2}
									pr={1}
									py={0.5}
									fontSize='xs'>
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
					</Box>
				))}
			</Flex>

			{duplicate && (
				<Text
					fontSize='xs'
					color='fg.error'>
					Two attributes are both called “{duplicate}”. Give each its own name.
				</Text>
			)}

			<Flex
				gap={2}
				align='center'>
				<Button
					size='sm'
					variant='outline'
					onClick={() => edit(r => [...r, { name: '', values: [], ownImages: false, isDefault: false, draft: '' }])}>
					<Plus size={14} /> Add attribute
				</Button>
				<Button
					size='sm'
					onClick={save}
					loading={saving}
					disabled={!doc || !!duplicate}>
					Save Product Attributes
				</Button>
				{dirty && (
					<Text
						fontSize='xs'
						color='fg.muted'>
						Unsaved changes
					</Text>
				)}
			</Flex>
			<Text
				fontSize='xs'
				color='fg.muted'>
				Changing a name or taking a value off here doesn’t change products already saved; they keep their variants.
			</Text>
		</Flex>
	);
};

export default ProductAttributesEditor;
