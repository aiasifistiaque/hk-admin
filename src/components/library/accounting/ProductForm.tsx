'use client';

import { FC, useEffect, useState } from 'react';
import { Box, Button, Checkbox, Flex, Grid, Input, Text, Textarea } from '@chakra-ui/react';
import { Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { useGetAllQuery, useGetByIdQuery, usePostMutation, useUpdateByIdMutation } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { idOf, num } from './productTools';

/**
 * HK Accounting's product / service page (DiziCashier's add and edit product): the item's own fields, an optional
 * variant list (each its own SKU, barcode, prices and opening stock) and the opening stock per warehouse.
 * It posts HK's Item shape: `hasVariant`, `variant[]`, `openingStock[]`.
 */
type Variant = { _id?: string; name: string; sku: string; barcode: string; buyPrice: string; price: string; qty: string; keep?: any };
const blankVariant = (): Variant => ({ name: '', sku: '', barcode: '', buyPrice: '', price: '', qty: '' });

const Label: FC<{ children: any }> = ({ children }) => (
	<Text
		fontSize='sm'
		mb={1}
		fontWeight={500}>
		{children}
	</Text>
);

const ProductForm: FC<{ id?: string }> = ({ id }) => {
	const router = useRouter();
	const editing = !!id;
	const doc = useGetByIdQuery({ path: 'items', id: id! }, { skip: !editing });
	const categories = useGetAllQuery({ path: 'categories', limit: 1000, sort: 'name' });
	const units = useGetAllQuery({ path: 'units', limit: 1000, sort: 'name' });
	const taxes = useGetAllQuery({ path: 'taxes', limit: 1000 });
	const warehouses = useGetAllQuery({ path: 'warehouses', limit: 100, sort: 'name' });
	const [post, { isLoading: posting }] = usePostMutation();
	const [update, { isLoading: updating }] = useUpdateByIdMutation();

	const [f, setF] = useState<Record<string, any>>({ kind: 'product', name: '', barcode: '', sku: '', unit: '', saleTax: '', buyTax: '', buyPrice: '', price: '', wholesalePrice: '', minStock: '', warranty: '', description: '' });
	const [cats, setCats] = useState<string[]>([]);
	const [hasVariant, setHasVariant] = useState(false);
	const [variants, setVariants] = useState<Variant[]>([]);
	const [stock, setStock] = useState<Record<string, string>>({});
	const set = (k: string, v: any) => setF(o => ({ ...o, [k]: v }));

	useEffect(() => {
		const d = doc.data;
		if (!editing || !d?._id) return;
		setF({
			kind: d.kind || 'product',
			name: d.name || '',
			barcode: d.barcode || '',
			sku: d.sku || '',
			unit: idOf(d.unit),
			saleTax: idOf(d.saleTax),
			buyTax: idOf(d.buyTax),
			buyPrice: d.buyPrice ? String(d.buyPrice) : '',
			price: d.price ? String(d.price) : '',
			wholesalePrice: d.wholesalePrice ? String(d.wholesalePrice) : '',
			minStock: d.minStock ? String(d.minStock) : '',
			warranty: d.warranty || '',
			description: d.description || '',
		});
		setCats(((d.categories || []) as any[]).map(idOf));
		setHasVariant(!!d.hasVariant);
		setVariants(
			((d.variant || []) as any[]).map(v => ({
				_id: v._id,
				name: v.name || '',
				sku: v.sku || '',
				barcode: v.barcode || '',
				buyPrice: v.buyPrice ? String(v.buyPrice) : '',
				price: v.price ? String(v.price) : '',
				qty: '',
				keep: v,
			}))
		);
	}, [doc.data, editing]);

	const setVariant = (i: number, patch: Partial<Variant>) => setVariants(vs => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));
	const firstWarehouse = String((warehouses.data?.doc || [])[0]?._id || '');

	const save = async () => {
		if (!f.name.trim()) return toaster.create({ title: 'Give the product a name', type: 'error' });
		if (hasVariant && !variants.some(v => v.name.trim())) return toaster.create({ title: 'Add at least one variant, or switch variants off', type: 'error' });
		const body: Record<string, any> = {
			kind: f.kind,
			name: f.name.trim(),
			barcode: f.barcode,
			sku: f.sku,
			buyPrice: num(f.buyPrice),
			price: num(f.price),
			wholesalePrice: num(f.wholesalePrice),
			minStock: num(f.minStock),
			warranty: f.warranty,
			description: f.description,
			categories: cats,
			hasVariant,
		};
		if (f.unit) body.unit = f.unit;
		if (f.saleTax) body.saleTax = f.saleTax;
		if (f.buyTax) body.buyTax = f.buyTax;
		if (hasVariant) {
			body.variant = variants
				.filter(v => v.name.trim())
				.map(v => ({
					...(v.keep || {}),
					...(v._id ? { _id: v._id } : {}),
					name: v.name.trim(),
					prodName: f.name.trim(),
					sku: v.sku,
					barcode: v.barcode,
					buyPrice: num(v.buyPrice),
					price: num(v.price),
					// Opening stock is only taken when a variant is new; the stock rows hold it afterwards.
					...(!v._id && num(v.qty) > 0 && firstWarehouse ? { openingStock: [{ warehouse: firstWarehouse, stock: num(v.qty) }] } : {}),
				}));
		} else if (!editing) {
			const rows = Object.entries(stock).filter(([, q]) => num(q) > 0).map(([warehouse, q]) => ({ warehouse, stock: num(q) }));
			if (rows.length) body.openingStock = rows;
		}
		const res: any = editing ? await update({ path: 'items', id: id!, body }) : await post({ path: 'items', body });
		if (res?.error) return toaster.create({ title: 'Not saved', description: res.error?.data?.message || 'Try again.', type: 'error' });
		toaster.create({ title: editing ? 'Product saved' : 'Product added', type: 'success' });
		router.push('/items');
	};

	const opt = (docs: any[] | undefined, label = (d: any) => d.name) => [{ value: '', label: 'None' }, ...(docs || []).map(d => ({ value: String(d._id), label: label(d) }))];
	const text = (k: string, label: string, type = 'text') => (
		<Box>
			<Label>{label}</Label>
			<Input
				size='sm'
				type={type}
				value={f[k]}
				onChange={e => set(k, e.target.value)}
			/>
		</Box>
	);

	return (
		<Layout
			title={editing ? 'Edit Product' : 'Add Product'}
			path='items'>
			<Flex
				direction='column'
				gap={5}
				pb={10}
				maxW='980px'>
				<Grid
					templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
					gap={4}>
					<Box>
						<Label>Type</Label>
						<Dropdown
							size='sm'
							value={f.kind}
							onChange={v => set('kind', v)}
							items={[
								{ value: 'product', label: 'Product' },
								{ value: 'service', label: 'Service' },
							]}
						/>
					</Box>
					{text('name', 'Name *')}
					{text('barcode', 'Barcode')}
					{text('sku', 'SKU')}
					<Box>
						<Label>Unit</Label>
						<Dropdown
							size='sm'
							value={f.unit}
							onChange={v => set('unit', v)}
							items={opt(units.data?.doc, d => d.symbol || d.name)}
						/>
					</Box>
					{text('warranty', 'Warranty')}
					{text('buyPrice', 'Buying Price', 'number')}
					{text('price', 'Selling Price', 'number')}
					{text('wholesalePrice', 'Wholesale Price', 'number')}
					{text('minStock', 'Reorder Level', 'number')}
					<Box>
						<Label>Buying Tax</Label>
						<Dropdown
							size='sm'
							value={f.buyTax}
							onChange={v => set('buyTax', v)}
							items={opt(taxes.data?.doc, d => `${d.name} (${d.percentage}%)`)}
						/>
					</Box>
					<Box>
						<Label>Selling Tax</Label>
						<Dropdown
							size='sm'
							value={f.saleTax}
							onChange={v => set('saleTax', v)}
							items={opt(taxes.data?.doc, d => `${d.name} (${d.percentage}%)`)}
						/>
					</Box>
				</Grid>

				<Box>
					<Label>Categories</Label>
					<Flex
						gap={2}
						wrap='wrap'>
						{((categories.data?.doc || []) as any[]).map(c => {
							const on = cats.includes(String(c._id));
							return (
								<Button
									key={c._id}
									size='xs'
									variant={on ? 'solid' : 'outline'}
									onClick={() => setCats(cs => (on ? cs.filter(x => x !== String(c._id)) : [...cs, String(c._id)]))}>
									{c.name}
								</Button>
							);
						})}
					</Flex>
				</Box>

				<Box>
					<Label>Description</Label>
					<Textarea
						size='sm'
						rows={3}
						value={f.description}
						onChange={e => set('description', e.target.value)}
					/>
				</Box>

				<Checkbox.Root
					size='sm'
					checked={hasVariant}
					onCheckedChange={e => {
						setHasVariant(!!e.checked);
						if (e.checked && !variants.length) setVariants([blankVariant()]);
					}}>
					<Checkbox.HiddenInput />
					<Checkbox.Control />
					<Checkbox.Label>This product has variants (size, colour, ...)</Checkbox.Label>
				</Checkbox.Root>

				{hasVariant ? (
					<Box>
						<Text
							fontWeight={600}
							mb={2}>
							Variants
						</Text>
						<Flex
							direction='column'
							gap={2}>
							{variants.map((v, i) => (
								<Grid
									key={v._id || i}
									templateColumns={{ base: '1fr 1fr', md: '2fr 1fr 1fr 1fr 1fr 1fr auto' }}
									gap={2}
									alignItems='end'>
									<Box>
										<Label>Variant</Label>
										<Input size='sm' placeholder='e.g. Red / M' value={v.name} onChange={e => setVariant(i, { name: e.target.value })} />
									</Box>
									<Box>
										<Label>SKU</Label>
										<Input size='sm' value={v.sku} onChange={e => setVariant(i, { sku: e.target.value })} />
									</Box>
									<Box>
										<Label>Barcode</Label>
										<Input size='sm' value={v.barcode} onChange={e => setVariant(i, { barcode: e.target.value })} />
									</Box>
									<Box>
										<Label>Buy price</Label>
										<Input size='sm' type='number' value={v.buyPrice} onChange={e => setVariant(i, { buyPrice: e.target.value })} />
									</Box>
									<Box>
										<Label>Sell price</Label>
										<Input size='sm' type='number' value={v.price} onChange={e => setVariant(i, { price: e.target.value })} />
									</Box>
									<Box>
										<Label>{v._id ? 'Stock' : 'Opening stock'}</Label>
										<Input size='sm' type='number' disabled={!!v._id} value={v.qty} onChange={e => setVariant(i, { qty: e.target.value })} />
									</Box>
									<Button
										size='sm'
										variant='ghost'
										colorPalette='red'
										aria-label='Remove variant'
										onClick={() => setVariants(vs => vs.filter((_, j) => j !== i))}>
										<Trash2 size={15} />
									</Button>
								</Grid>
							))}
						</Flex>
						<Button
							mt={3}
							size='xs'
							variant='outline'
							onClick={() => setVariants(vs => [...vs, blankVariant()])}>
							<Plus size={14} /> Add variant
						</Button>
					</Box>
				) : (
					!editing &&
					f.kind === 'product' && (
						<Box>
							<Text
								fontWeight={600}
								mb={2}>
								Opening stock
							</Text>
							<Grid
								templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
								gap={3}>
								{((warehouses.data?.doc || []) as any[]).map(w => (
									<Box key={w._id}>
										<Label>{w.name}</Label>
										<Input
											size='sm'
											type='number'
											min={0}
											value={stock[String(w._id)] || ''}
											onChange={e => setStock(s => ({ ...s, [String(w._id)]: e.target.value }))}
										/>
									</Box>
								))}
							</Grid>
						</Box>
					)
				)}

				<Flex
					gap={3}
					pt={4}
					borderTopWidth='1px'
					borderColor='border.muted'>
					<Button
						size='sm'
						loading={posting || updating}
						onClick={save}>
						Save
					</Button>
					<Button
						size='sm'
						variant='outline'
						onClick={() => router.push('/items')}>
						Cancel
					</Button>
				</Flex>
			</Flex>
		</Layout>
	);
};

export default ProductForm;
