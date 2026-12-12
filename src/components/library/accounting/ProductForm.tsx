'use client';

import QuillEditor from '../utils/inputs/VEditorr';
import { FC, Fragment, ReactNode, useEffect, useMemo, useState } from 'react';
import { Box, Button, Flex, Grid, Input, Switch, Table, Text, Textarea } from '@chakra-ui/react';
import { Check, ImageIcon, Plus, Settings2, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton, Layout } from '@/components/library';
import { styles } from '@/components/library/config';
import { VImageArray } from '@/components/library/utils/inputs';
import { Dropdown } from '@/components/library/cl';
import { Crumbs } from '@/components/library/cl';
import { HOME } from '../config/lib/constants/panel';
import { useGetAllQuery, useGetByIdQuery, usePostMutation, useUpdateByIdMutation } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { flatImages } from './catalog';
import { idOf, num } from './productTools';
import ServiceForm from './ServiceForm';
import { useProductAttributes } from './productAttributes';

/**
 * HK Accounting's product / service page (HK-23): DiziCashier's fields plus HK's website fields, the Show on site
 * switch (the item's status, D10) and the variant editor. Variants stay embedded in the item (D11): attributes
 * ("Colour: Red, Blue" / "Size: S, M") become one row per combination with its own images, sku, barcode, prices and
 * opening stock per warehouse. Posts HK's Item shape: `hasVariant`, `attributes`, `customAttributes`, `variant[]`.
 */

type Attr = { label: string; values: string };
type Variant = {
	_id?: string;
	name: string;
	attributes: { label: string; value: string }[];
	sku: string;
	barcode: string;
	buyPrice: string;
	price: string;
	images: string[];
	stock: Record<string, string>;
	keep?: any;
};

const Label: FC<{ children: any }> = ({ children }) => (
	<Text
		fontSize='sm'
		mb={1}
		fontWeight={500}>
		{children}
	</Text>
);

const Section: FC<{ title: string; hint?: string; children: any }> = ({ title, hint, children }) => (
	<Box
		borderWidth='1px'
		borderColor='border.muted'
		rounded='md'
		p={4}>
		<Text fontWeight={600}>{title}</Text>
		{hint && (
			<Text
				fontSize='xs'
				color='fg.muted'
				mb={3}>
				{hint}
			</Text>
		)}
		<Box mt={hint ? 0 : 3}>{children}</Box>
	</Box>
);

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const split = (s: string) => [...new Set(s.split(',').map(x => x.trim()).filter(Boolean))];
/** The key an attribute is saved under. The website reads `color` and `size`, so "Colour" is stored as `color`. */
export const keyOf = (label: string) => {
	const k = label.trim().toLowerCase();
	return k === 'colour' ? 'color' : k;
};
const nameOf = (attrs: { label: string; value: string }[]) => attrs.map(a => `${keyOf(a.label)}-${a.value}`).join(',');
const randomBarcode = () => String(Math.floor(1e11 + Math.random() * 9e11));

/** Every combination of the attributes' values, in the order the attributes are listed. */
export const combinations = (attrs: Attr[]): { label: string; value: string }[][] =>
	attrs
		.filter(a => a.label.trim() && split(a.values).length)
		.reduce<{ label: string; value: string }[][]>(
			(acc, a) => acc.flatMap(row => split(a.values).map(value => [...row, { label: a.label.trim(), value }])),
			[[]]
		)
		.filter(r => r.length);

const emptyForm = {
	kind: 'product',
	name: '',
	barcode: '',
	sku: '',
	unit: '',
	saleTax: '',
	buyTax: '',
	buyPrice: '',
	price: '',
	wholesalePrice: '',
	minStock: '',
	warranty: '',
	brand: '',
	description: '',
	returnsContent: '',
	metaTitle: '',
	metaDescription: '',
	keywords: '',
};

const QUICK: Record<string, { title: string; label: string }> = {
	brands: { title: 'Add brand', label: 'Brand name' },
	categories: { title: 'Add category', label: 'Category name' },
	collections: { title: 'Add collection', label: 'Collection name' },
};

/** Adds a brand, category or collection without leaving the product page; the new one is picked for the product. */
const QuickAdd: FC<{ kind: 'brands' | 'categories' | 'collections'; onClose: () => void; onAdded: (doc: any) => void }> = ({ kind, onClose, onAdded }) => {
	const [name, setName] = useState('');
	const [post, { isLoading }] = usePostMutation();
	const q = QUICK[kind];
	const save = async () => {
		if (!name.trim()) return toaster.create({ title: `Enter the ${q.label.toLowerCase()}`, type: 'error' });
		const res: any = await post({ path: kind, body: { name: name.trim() } });
		if (res?.error) return toaster.create({ title: 'Not added', description: res.error?.data?.message || 'Try again.', type: 'error' });
		const doc = res.data?.doc && !Array.isArray(res.data.doc) ? res.data.doc : res.data;
		if (!doc?._id) return toaster.create({ title: 'Added', description: 'Reload the list to see it.', type: 'success' });
		toaster.create({ title: 'Added', type: 'success' });
		onAdded(doc);
	};
	return (
		<Dialog
			isOpen
			onClose={() => !isLoading && onClose()}
			forceModal>
			<DialogHeader divider>{q.title}</DialogHeader>
			<DialogCloseButton />
			<DialogBody>
				<Label>{q.label}</Label>
				<Input
					size='sm'
					value={name}
					autoFocus
					onChange={e => setName(e.target.value)}
					onKeyDown={e => e.key === 'Enter' && save()}
				/>
			</DialogBody>
			<DialogFooter>
				<DiscardButton
					onClick={onClose}
					disabled={isLoading}>
					Discard
				</DiscardButton>
				<Button
					{...(styles.MODAL_BUTTON as any)}
					loading={isLoading}
					onClick={save}>
					Add
				</Button>
			</DialogFooter>
		</Dialog>
	);
};

const ProductEditor: FC<{ id?: string }> = ({ id }) => {
	const router = useRouter();
	const params = useSearchParams();
	const editing = !!id;
	// Duplicate: `?copy=<id>` fills the form from that product but saves it as a new one.
	const copyId = !id ? params.get('copy') : null;
	const source = id || copyId;
	const doc = useGetByIdQuery({ path: 'items', id: source! }, { skip: !source });
	const categories = useGetAllQuery({ path: 'categories', limit: 1000, sort: 'name' });
	const collections = useGetAllQuery({ path: 'collections', limit: 500, sort: 'name' });
	const brands = useGetAllQuery({ path: 'brands', limit: 500, sort: 'name' });
	const units = useGetAllQuery({ path: 'units', limit: 1000, sort: 'name' });
	const taxes = useGetAllQuery({ path: 'taxes', limit: 1000 });
	const warehouses = useGetAllQuery({ path: 'warehouses', limit: 100, sort: 'name' });
	const [post, { isLoading: posting }] = usePostMutation();
	const [update, { isLoading: updating }] = useUpdateByIdMutation();

	const [f, setF] = useState<Record<string, any>>({ ...emptyForm, kind: params.get('kind') === 'service' ? 'service' : 'product' });
	const [cats, setCats] = useState<string[]>([]);
	const [cols, setCols] = useState<string[]>([]);
	const [images, setImages] = useState<string[]>([]);
	const [shipping, setShipping] = useState<{ title: string; description: string }[]>([]);
	const [onSite, setOnSite] = useState(false);
	const [hasVariant, setHasVariant] = useState(false);
	const [attrs, setAttrs] = useState<Attr[]>([
		{ label: 'Colour', values: '' },
		{ label: 'Size', values: '' },
	]);
	const [variants, setVariants] = useState<Variant[]>([]);
	const [stock, setStock] = useState<Record<string, string>>({});
	const [openImages, setOpenImages] = useState<Record<number, boolean>>({});
	// The attribute (label, lower-cased) whose values each carry their own images, and those images per value.
	const [imageAttr, setImageAttr] = useState('');
	const [valueImages, setValueImages] = useState<Record<string, string[]>>({});
	const set = (k: string, v: any) => setF(o => ({ ...o, [k]: v }));
	const whs: any[] = useMemo(() => warehouses.data?.doc || [], [warehouses.data]);
	const isService = f.kind === 'service';
	// Attributes and their values come from Settings → Product Attributes; the attribute marked Own images there is the
	// one whose values carry pictures. A product saved before that (or one whose attribute isn't in Settings) keeps its own.
	const catalog = useProductAttributes();
	const settingOf = (label: string) => catalog.list.find(a => keyOf(a.name) === keyOf(label));
	const settingsImageAttr = catalog.list.find(a => a.ownImages);
	const effImageAttr = settingsImageAttr ? keyOf(settingsImageAttr.name) : imageAttr;
	const [attrsTouched, setAttrsTouched] = useState(false);
	const editAttrs = (fn: (r: Attr[]) => Attr[]) => {
		setAttrsTouched(true);
		setAttrs(fn);
	};
	// A new product starts with every attribute from Settings, no values ticked (rows left empty are ignored).
	useEffect(() => {
		if (!source && !attrsTouched && catalog.list.length) setAttrs(catalog.list.map(a => ({ label: a.name, values: '' })));
	}, [source, attrsTouched, catalog.list]);
	const imageAttrValues = useMemo(() => {
		const a = attrs.find(x => x.label.trim() && keyOf(x.label) === effImageAttr);
		return a ? split(a.values) : [];
	}, [attrs, effImageAttr]);
	const imageAttrLabel = attrs.find(x => x.label.trim() && keyOf(x.label) === effImageAttr)?.label.trim() || '';
	const imageAttrName = settingOf(imageAttrLabel)?.name || imageAttrLabel;
	/** A value as Settings spells it ("red" saved on an older product shows as Red). */
	const shownValue = (label: string, value: string) => settingOf(label)?.values.find(o => same(o, value)) || value;
	/** Tick or untick one value; the row keeps Settings' order, then any values only this product has. */
	const toggleValue = (i: number, value: string) =>
		editAttrs(r =>
			r.map((x, j) => {
				if (j !== i) return x;
				// Values match without case: a product saved with "red" ticks Settings' "Red" and keeps its own spelling.
				const cur = split(x.values);
				const next = cur.some(v => same(v, value)) ? cur.filter(v => !same(v, value)) : [...cur, value];
				const order = (settingOf(x.label)?.values || []).map(v => v.toLowerCase());
				const rank = (v: string) => (order.indexOf(v.toLowerCase()) < 0 ? 1e9 : order.indexOf(v.toLowerCase()));
				next.sort((p, q) => rank(p) - rank(q));
				return { ...x, values: next.join(', ') };
			})
		);

	useEffect(() => {
		const d = doc.data;
		if (!source || !d?._id) return;
		const copying = !editing;
		setF({
			kind: d.kind || 'product',
			name: copying ? `${d.name || ''} (Copy)` : d.name || '',
			barcode: copying ? '' : d.barcode || '',
			sku: copying ? '' : d.sku || '',
			unit: idOf(d.unit),
			saleTax: idOf(d.saleTax),
			buyTax: idOf(d.buyTax),
			buyPrice: d.buyPrice ? String(d.buyPrice) : '',
			price: d.price ? String(d.price) : '',
			wholesalePrice: d.wholesalePrice ? String(d.wholesalePrice) : '',
			minStock: d.minStock ? String(d.minStock) : '',
			warranty: d.warranty || '',
			brand: idOf(d.brand),
			description: d.description || '',
			returnsContent: d.returnsContent || '',
			metaTitle: d.seo?.metaTitle || '',
			metaDescription: d.seo?.metaDescription || '',
			keywords: (d.seo?.keywords || []).join(', '),
		});
		setCats(((d.categories || []) as any[]).map(idOf));
		setCols(((d.collections || []) as any[]).map(idOf));
		setImages(flatImages(d.images));
		setShipping((d.shipping || []).map((s: any) => ({ title: s.title || '', description: s.description || '' })));
		setOnSite(d.status === 'published');
		setHasVariant(!!d.hasVariant);
		const labels: string[] = d.attributes?.length ? d.attributes : [...new Set<string>(((d.variant || []) as any[]).flatMap(v => (v.attributes || []).map((a: any) => a.label)))];
		if (labels.length)
			setAttrs(
				labels.map(l => {
					const fromCustom: string[] | undefined = d.customAttributes?.[l] || d.customAttributes?.[String(l).toLowerCase()];
					const fromVariants = [...new Set<string>(((d.variant || []) as any[]).map(v => (v.attributes || []).find((a: any) => a.label === l)?.value).filter(Boolean))];
					return { label: String(l), values: (fromCustom?.length ? fromCustom : fromVariants).join(', ') };
				})
			);
		setImageAttr(d.imageAttribute || '');
		setValueImages(Object.fromEntries(((d.attributeImages || []) as any[]).map(r => [String(r.value), flatImages(r.images)])));
		setVariants(
			((d.variant || []) as any[]).map(v => ({
				_id: copying ? undefined : v._id,
				name: v.name || '',
				attributes: (v.attributes || []).map((a: any) => ({ label: a.label, value: a.value })),
				sku: copying ? '' : v.sku || '',
				barcode: copying ? '' : v.barcode || '',
				buyPrice: v.buyPrice ? String(v.buyPrice) : '',
				price: v.price ? String(v.price) : '',
				images: flatImages(v.images),
				stock: {},
				keep: copying ? { ...v, _id: undefined } : v,
			}))
		);
	}, [doc.data, source]); // eslint-disable-line react-hooks/exhaustive-deps

	const setVariant = (i: number, patch: Partial<Variant>) => setVariants(vs => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));

	/** Rows for every combination; one that already exists keeps its id, images, prices and stock. */
	const generate = () => {
		const combos = combinations(attrs);
		if (!combos.length) return toaster.create({ title: 'Type some values first', description: 'For example Colour: Red, Blue and Size: S, M, L.', type: 'error' });
		if (combos.length > 200) return toaster.create({ title: `${combos.length} combinations is too many`, description: 'Keep it under 200.', type: 'error' });
		const old = new Map(variants.map(v => [v.name, v]));
		const used = new Set(variants.map(v => v.barcode).filter(Boolean));
		setVariants(
			combos.map(c => {
				const name = nameOf(c);
				const had = old.get(name);
				if (had) return had;
				let barcode = randomBarcode();
				while (used.has(barcode)) barcode = randomBarcode();
				used.add(barcode);
				return { name, attributes: c, sku: '', barcode, buyPrice: f.buyPrice, price: f.price, images: [], stock: {} };
			})
		);
		setHasVariant(true);
		toaster.create({ title: `${combos.length} variants ready`, description: 'Set their prices, images and stock, then Save.', type: 'success' });
	};

	const save = async () => {
		if (!f.name.trim()) return toaster.create({ title: 'Give it a name', type: 'error' });
		if (hasVariant && !variants.length) return toaster.create({ title: 'Generate the variants first, or switch variants off', type: 'error' });
		const seo: Record<string, any> = {};
		if (f.metaTitle) seo.metaTitle = f.metaTitle;
		if (f.metaDescription) seo.metaDescription = f.metaDescription;
		if (f.keywords) seo.keywords = split(f.keywords);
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
			returnsContent: f.returnsContent,
			shipping: shipping.filter(s => s.title.trim() || s.description.trim()),
			categories: cats,
			collections: cols,
			images,
			hasVariant,
			status: onSite ? 'published' : 'draft',
			...(Object.keys(seo).length ? { seo } : {}),
		};
		if (f.unit) body.unit = f.unit;
		if (f.saleTax) body.saleTax = f.saleTax;
		if (f.buyTax) body.buyTax = f.buyTax;
		if (f.brand) body.brand = f.brand;
		if (hasVariant) {
			const used = attrs.filter(a => a.label.trim() && split(a.values).length);
			body.attributes = used.map(a => keyOf(a.label));
			body.customAttributes = Object.fromEntries(used.map(a => [keyOf(a.label), split(a.values)]));
			const imgAttr = used.find(a => keyOf(a.label) === effImageAttr);
			// Sent only when the product uses per-value images (or did, to clear them), so other saves don't depend on the backend knowing these fields.
			if (imgAttr || (editing && doc.data?.imageAttribute)) {
				body.imageAttribute = imgAttr ? effImageAttr : '';
				body.attributeImages = imgAttr ? split(imgAttr.values).map(value => ({ value, images: valueImages[value] || [] })) : [];
			}
			body.variant = variants.map(v => {
				// Images set on an attribute value (every Red variant) replace the variant's own.
				const shared = imgAttr ? valueImages[v.attributes.find(a => keyOf(a.label) === effImageAttr)?.value || ''] : undefined;
				const colour = v.attributes.find(a => /colou?r/i.test(a.label))?.value;
				const size = v.attributes.find(a => /size/i.test(a.label))?.value;
				const opening = whs.map(w => ({ warehouse: String(w._id), stock: num(v.stock[String(w._id)]) })).filter(r => r.stock > 0);
				return {
					...(v.keep || {}),
					...(v._id ? { _id: v._id } : {}),
					name: v.name,
					prodName: [f.name.trim(), ...v.attributes.map(a => `${a.label}=${a.value}`)].join(', '),
					attributes: v.attributes.map(a => ({ label: keyOf(a.label), value: a.value })),
					...(colour ? { color: colour } : {}),
					...(size ? { size } : {}),
					sku: v.sku,
					barcode: v.barcode,
					buyPrice: num(v.buyPrice),
					price: num(v.price),
					images: shared?.length ? shared : v.images,
					// Opening stock is only taken for a new variant; the stock rows hold it afterwards.
					...(!v._id && opening.length ? { openingStock: opening } : {}),
				};
			});
		} else if (!editing) {
			const rows = Object.entries(stock).filter(([, q]) => num(q) > 0).map(([warehouse, q]) => ({ warehouse, stock: num(q) }));
			if (rows.length) body.openingStock = rows;
		}
		const res: any = editing ? await update({ path: 'items', id: id!, body }) : await post({ path: 'items', body });
		if (res?.error) return toaster.create({ title: 'Not saved', description: res.error?.data?.message || 'Try again.', type: 'error' });
		toaster.create({ title: editing ? 'Saved' : 'Added', type: 'success' });
		router.push(isService ? '/items?kind=service' : '/items');
	};

	// Brands, categories and collections added from this page; merged in until the lists refetch.
	const [added, setAdded] = useState<Record<string, any[]>>({});
	const [adding, setAdding] = useState<null | 'brands' | 'categories' | 'collections'>(null);
	const withAdded = (kind: string, docs: any[] | undefined) => {
		const have = new Set((docs || []).map(d => String(d._id)));
		return [...(docs || []), ...(added[kind] || []).filter(d => !have.has(String(d._id)))];
	};
	const opt = (docs: any[] | undefined, label = (d: any) => d.name) => [{ value: '', label: 'None' }, ...(docs || []).map(d => ({ value: String(d._id), label: label(d) }))];
	const addButton = (kind: 'brands' | 'categories' | 'collections', label: string) => (
		<Button
			size='xs'
			variant='outline'
			onClick={() => setAdding(kind)}>
			<Plus size={12} /> {label}
		</Button>
	);
	const text = (k: string, label: string, type = 'text', extra?: any) => (
		<Box>
			<Label>{label}</Label>
			<Input
				size='sm'
				type={type}
				value={f[k]}
				onChange={e => set(k, e.target.value)}
				{...extra}
			/>
		</Box>
	);
	const area = (k: string, label: string, rows = 3) => (
		<Box>
			<Label>{label}</Label>
			<Textarea
				size='sm'
				rows={rows}
				value={f[k]}
				onChange={e => set(k, e.target.value)}
			/>
		</Box>
	);
	const chips = (docs: any[] | undefined, picked: string[], setPicked: (v: string[]) => void, extra?: ReactNode) => (
		<Flex
			gap={2}
			wrap='wrap'>
			{(docs || []).map(c => {
				const on = picked.includes(String(c._id));
				return (
					<Button
						key={c._id}
						size='xs'
						variant={on ? 'solid' : 'outline'}
						onClick={() => setPicked(on ? picked.filter(x => x !== String(c._id)) : [...picked, String(c._id)])}>
						{c.name}
					</Button>
				);
			})}
			{extra}
		</Flex>
	);

	const onAdded = (kind: 'brands' | 'categories' | 'collections', doc: any) => {
		setAdded(a => ({ ...a, [kind]: [...(a[kind] || []), doc] }));
		if (kind === 'brands') set('brand', String(doc._id));
		if (kind === 'categories') setCats(c => [...c, String(doc._id)]);
		if (kind === 'collections') setCols(c => [...c, String(doc._id)]);
		setAdding(null);
	};

	const noun = isService ? 'Service' : 'Product';

	return (
		<Layout
			title={`${editing ? 'Edit' : 'Add'} ${noun}`}
			path='items'>
			<Flex
				direction='column'
				gap={5}
				pb={10}
				maxW='1100px'>
				<Crumbs
					data={[
						{ href: HOME, title: 'Home' },
						{ href: '/product-list', title: isService ? 'Services' : 'Products' },
						{ href: '', title: editing ? `Edit ${noun}` : `Add ${noun}` },
					]}
				/>
				<Section title={`${noun} details`}>
					<Grid
						templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
						gap={4}>
						<Box>
							<Label>Type</Label>
							<Dropdown
								size='sm'
								value={f.kind}
								onChange={v => (v === 'service' && !editing ? router.replace('/product-form?kind=service') : set('kind', v))}
								items={[
									{ value: 'product', label: 'Product' },
									{ value: 'service', label: 'Service' },
								]}
							/>
						</Box>
						{text('name', 'Name *')}
						<Box>
							<Label>Barcode</Label>
							<Flex gap={2}>
								<Input
									size='sm'
									value={f.barcode}
									onChange={e => set('barcode', e.target.value)}
								/>
								<Button
									size='sm'
									variant='outline'
									onClick={() => set('barcode', randomBarcode())}>
									<Wand2 size={14} /> Generate
								</Button>
							</Flex>
						</Box>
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
						<Box>
							<Label>Brand</Label>
							<Flex gap={2}>
								<Box flex={1}>
									<Dropdown
										size='sm'
										value={f.brand}
										onChange={v => set('brand', v)}
										items={opt(withAdded('brands', brands.data?.doc))}
									/>
								</Box>
								{addButton('brands', 'Add')}
							</Flex>
						</Box>
						{text('warranty', 'Warranty')}
						{!isService && text('minStock', 'Reorder Level', 'number')}
					</Grid>
					<Box mt={4}>
						<Label>Categories</Label>
						{chips(withAdded('categories', categories.data?.doc), cats, setCats, addButton('categories', 'New category'))}
					</Box>
					<Box mt={4}>
						<Label>Collections</Label>
						{chips(withAdded('collections', collections.data?.doc), cols, setCols, addButton('collections', 'New collection'))}
					</Box>
				</Section>

				<Section title='Pricing and tax'>
					<Grid
						templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
						gap={4}>
						{text('buyPrice', 'Buying Price', 'number')}
						{text('price', 'Selling Price', 'number')}
						{text('wholesalePrice', 'Wholesale Price', 'number')}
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
				</Section>

				<Section
					title='Website'
					hint='What the online store shows. Switch Show on site off to keep it in the books only.'>
					<Switch.Root
						size='md'
						checked={onSite}
						onCheckedChange={e => setOnSite(!!e.checked)}>
						<Switch.HiddenInput aria-label='Show on site' />
						<Switch.Control />
						<Switch.Label>Show on site</Switch.Label>
					</Switch.Root>
					<Box mt={4}>
						<VImageArray
							label='Images'
							value={images}
							onChange={(payload: any, action?: string) => {
								if (action === 'reorder') setImages(payload);
								else if (action === 'delete') setImages(a => a.filter(x => x !== payload));
								else if (payload) setImages(a => [...a, ...flatImages(payload)]);
							}}
						/>
					</Box>
					<Flex
						direction='column'
						gap={4}
						mt={4}>
						<QuillEditor
							label='Description'
							name='description'
							value={f.description}
							onChange={(e: any) => set('description', e.target.value)}
						/>
						{area('returnsContent', 'Returns')}
						<Box>
							<Label>Shipping</Label>
							<Flex
								direction='column'
								gap={2}>
								{shipping.map((s, i) => (
									<Flex
										key={i}
										gap={2}>
										<Input
											size='sm'
											maxW='220px'
											placeholder='Title'
											value={s.title}
											onChange={e => setShipping(r => r.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
										/>
										<Input
											size='sm'
											placeholder='Description'
											value={s.description}
											onChange={e => setShipping(r => r.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))}
										/>
										<Button
											size='sm'
											variant='ghost'
											colorPalette='red'
											aria-label='Remove shipping row'
											onClick={() => setShipping(r => r.filter((_, j) => j !== i))}>
											<Trash2 size={15} />
										</Button>
									</Flex>
								))}
							</Flex>
							<Button
								mt={2}
								size='xs'
								variant='outline'
								onClick={() => setShipping(r => [...r, { title: '', description: '' }])}>
								<Plus size={14} /> Add shipping row
							</Button>
						</Box>
						<Grid
							templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
							gap={4}>
							{text('metaTitle', 'SEO title', 'text', { maxLength: 70 })}
							{text('keywords', 'SEO keywords (comma separated)')}
						</Grid>
						{area('metaDescription', 'SEO description', 2)}
					</Flex>
				</Section>

				{!isService && (
					<Section
						title='Variants'
						hint='Colour, size, … Each combination is one row with its own images, SKU, barcode, prices and opening stock.'>
						<Flex
							align='center'
							gap={3}
							mb={3}>
							<Switch.Root
								size='sm'
								checked={hasVariant}
								onCheckedChange={e => setHasVariant(!!e.checked)}>
								<Switch.HiddenInput aria-label='This product has variants' />
								<Switch.Control />
								<Switch.Label>This product has variants</Switch.Label>
							</Switch.Root>
						</Flex>

						{hasVariant ? (
							<>
									{catalog.list.length === 0 && !catalog.isLoading && (
										<Text fontSize='xs' color='fg.muted' mb={2}>
											No attributes are set up yet. Add Colour, Size and their values in{' '}
											<Box asChild color='fg' textDecoration='underline'><a href='/accounting-settings?tab=attributes'>Settings → Product Attributes</a></Box>{' '}
											to pick them here; until then type them below.
										</Text>
									)}
									<Flex
										direction='column'
										gap={3}>
										{attrs.map((a, i) => {
											const setting = settingOf(a.label);
											const chosen = split(a.values);
											const options = setting ? [...setting.values, ...chosen.filter(v => !setting.values.some(o => same(o, v)))] : [];
											const isOn = (v: string) => chosen.some(c => same(c, v));
											const allOn = options.every(isOn);
											const taken = attrs.filter((_, j) => j !== i).map(x => keyOf(x.label));
											const names = [
												...catalog.list.filter(c => !taken.includes(keyOf(c.name))).map(c => ({ value: c.name, label: c.name })),
												...(a.label.trim() && !setting ? [{ value: a.label, label: `${a.label} (not in Settings)` }] : []),
											];
											return (
												<Box
													key={i}
													borderWidth='1px'
													borderColor='border.muted'
													rounded='md'
													p={3}>
													<Flex
														gap={2}
														align='center'>
														{catalog.list.length ? (
															<Box w='220px'>
																<Dropdown
																	size='sm'
																	placeholder='Pick an attribute'
																	value={setting?.name || a.label}
																	items={names}
																	onChange={v => editAttrs(r => r.map((x, j) => (j === i ? { label: v, values: '' } : x)))}
																/>
															</Box>
														) : (
															<Input
																size='sm'
																maxW='180px'
																placeholder='Attribute (Colour)'
																value={a.label}
																onChange={e => editAttrs(r => r.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
															/>
														)}
														{a.label.trim() && keyOf(a.label) === effImageAttr && (
															<Flex
																align='center'
																gap={1}
																fontSize='xs'
																color='fg.muted'>
																<ImageIcon size={13} /> Own images
															</Flex>
														)}
														<Box flex={1} />
														{setting && options.length > 0 && (
															<Button
																size='xs'
																variant='ghost'
																onClick={() => editAttrs(r => r.map((x, j) => (j === i ? { ...x, values: (allOn ? [] : [...chosen, ...options.filter(v => !isOn(v))]).join(', ') } : x)))}>
																{allOn ? 'Clear' : 'Select all'}
															</Button>
														)}
														<Button
															size='sm'
															variant='ghost'
															colorPalette='red'
															aria-label='Remove attribute'
															onClick={() => editAttrs(r => r.filter((_, j) => j !== i))}>
															<Trash2 size={15} />
														</Button>
													</Flex>
													{setting ? (
														options.length ? (
															<Flex
																mt={3}
																gap={1.5}
																wrap='wrap'>
																{options.map(v => {
																	const on = isOn(v);
																	return (
																		<Button
																			key={v}
																			size='xs'
																			variant={on ? 'solid' : 'outline'}
																			aria-pressed={on}
																			onClick={() => toggleValue(i, v)}>
																			{on && <Check size={12} />}
																			{v}
																		</Button>
																	);
																})}
															</Flex>
														) : (
															<Text
																mt={2}
																fontSize='xs'
																color='fg.muted'>
																{setting.name} has no values yet. Add them in Settings → Product Attributes.
															</Text>
														)
													) : (
														<Input
															mt={3}
															size='sm'
															placeholder='Values, comma separated (Red, Blue)'
															value={a.values}
															onChange={e => editAttrs(r => r.map((x, j) => (j === i ? { ...x, values: e.target.value } : x)))}
														/>
													)}
												</Box>
											);
										})}
									</Flex>
								{imageAttrValues.length > 0 && (
									<Box
										mt={4}
										borderWidth='1px'
										borderColor='border.muted'
										rounded='md'
										p={3}>
										<Text fontWeight={500}>Images for each {imageAttrName}</Text>
										<Text
											fontSize='xs'
											color='fg.muted'
											mb={3}>
											Shoppers see these when they pick the value, whatever the other options are. They replace the images of every matching variant.
										</Text>
										<Flex
											direction='column'
											gap={4}>
											{imageAttrValues.map(value => (
												<Box key={value}>
													<Label>{shownValue(imageAttrLabel, value)}</Label>
													<VImageArray
														value={valueImages[value] || []}
														onChange={(payload: any, action?: string) => {
															const cur = valueImages[value] || [];
															const next = action === 'reorder' ? payload : action === 'delete' ? cur.filter(x => x !== payload) : payload ? [...cur, ...flatImages(payload)] : cur;
															setValueImages(m => ({ ...m, [value]: next }));
														}}
													/>
												</Box>
											))}
										</Flex>
									</Box>
								)}
								<Flex
									gap={2}
									mt={3}>
									<Button
										size='xs'
										variant='outline'
										disabled={catalog.list.length > 0 && catalog.list.every(c => attrs.some(x => keyOf(x.label) === keyOf(c.name)))}
										onClick={() => editAttrs(r => [...r, { label: catalog.list.find(c => !r.some(x => keyOf(x.label) === keyOf(c.name)))?.name || '', values: '' }])}>
										<Plus size={14} /> Add attribute
									</Button>
									<Button
										size='xs'
										onClick={generate}>
										<Sparkles size={14} /> Generate variants
									</Button>
									<Box flex={1} />
									<Button
										asChild
										size='xs'
										variant='ghost'>
										<a href='/accounting-settings?tab=attributes'>
											<Settings2 size={14} /> Manage attributes
										</a>
									</Button>
								</Flex>

								{variants.length > 0 && (
									<Box
										mt={4}
										overflowX='auto'>
										<Table.Root size='sm'>
											<Table.Header>
												<Table.Row>
													<Table.ColumnHeader>Variant</Table.ColumnHeader>
													<Table.ColumnHeader>SKU</Table.ColumnHeader>
													<Table.ColumnHeader minW='210px'>Barcode</Table.ColumnHeader>
													<Table.ColumnHeader>Buy price</Table.ColumnHeader>
													<Table.ColumnHeader>Sell price</Table.ColumnHeader>
													{whs.map(w => (
														<Table.ColumnHeader key={w._id}>{w.name}</Table.ColumnHeader>
													))}
													<Table.ColumnHeader />
												</Table.Row>
											</Table.Header>
											<Table.Body>
												{variants.map((v, i) => (
													<Fragment key={v._id || v.name}>
														<Table.Row>
															<Table.Cell whiteSpace='nowrap'>
																<Text fontWeight={500}>{v.attributes.map(a => a.value).join(' / ') || v.name}</Text>
																<Box
																	as='button'
																	fontSize='xs'
																	color='fg.muted'
																	display='inline-flex'
																	alignItems='center'
																	gap={1}
																	cursor='pointer'
																	onClick={() => setOpenImages(o => ({ ...o, [i]: !o[i] }))}>
																	<ImageIcon size={12} /> {v.images.length} image{v.images.length === 1 ? '' : 's'}
																</Box>
															</Table.Cell>
															<Table.Cell>
																<Input size='sm' minW='100px' value={v.sku} onChange={e => setVariant(i, { sku: e.target.value })} />
															</Table.Cell>
															<Table.Cell>
																<Flex gap={1}>
																	<Input size='sm' minW='120px' value={v.barcode} onChange={e => setVariant(i, { barcode: e.target.value })} />
																	<Button
																		size='xs'
																		variant='outline'
																		aria-label='Generate barcode'
																		onClick={() => setVariant(i, { barcode: randomBarcode() })}>
																		<Wand2 size={12} />
																	</Button>
																</Flex>
															</Table.Cell>
															<Table.Cell>
																<Input size='sm' w='90px' type='number' value={v.buyPrice} onChange={e => setVariant(i, { buyPrice: e.target.value })} />
															</Table.Cell>
															<Table.Cell>
																<Input size='sm' w='90px' type='number' value={v.price} onChange={e => setVariant(i, { price: e.target.value })} />
															</Table.Cell>
															{whs.map(w => (
																<Table.Cell key={w._id}>
																	<Input
																		size='sm'
																		w='80px'
																		type='number'
																		min={0}
																		disabled={!!v._id}
																		title={v._id ? 'Stock changes go through a purchase, adjustment or transfer' : 'Opening stock'}
																		placeholder={v._id ? '—' : '0'}
																		value={v.stock[String(w._id)] || ''}
																		onChange={e => setVariant(i, { stock: { ...v.stock, [String(w._id)]: e.target.value } })}
																	/>
																</Table.Cell>
															))}
															<Table.Cell>
																<Button
																	size='sm'
																	variant='ghost'
																	colorPalette='red'
																	aria-label='Remove variant'
																	onClick={() => setVariants(vs => vs.filter((_, j) => j !== i))}>
																	<Trash2 size={15} />
																</Button>
															</Table.Cell>
														</Table.Row>
														{openImages[i] && (
															<Table.Row key={`${v._id || v.name}-img`}>
																<Table.Cell colSpan={6 + whs.length}>
																	<VImageArray
																		value={v.images}
																		onChange={(payload: any, action?: string) => {
																			if (action === 'reorder') setVariant(i, { images: payload });
																			else if (action === 'delete') setVariant(i, { images: v.images.filter(x => x !== payload) });
																			else if (payload) setVariant(i, { images: [...v.images, ...flatImages(payload)] });
																		}}
																	/>
																</Table.Cell>
															</Table.Row>
														)}
													</Fragment>
												))}
											</Table.Body>
										</Table.Root>
									</Box>
								)}
							</>
						) : (
							!editing && (
								<Box>
									<Text
										fontWeight={500}
										mb={2}>
										Opening stock
									</Text>
									<Grid
										templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
										gap={3}>
										{whs.map(w => (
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
					</Section>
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
						onClick={() => router.push(isService ? '/items?kind=service' : '/items')}>
						Cancel
					</Button>
				</Flex>
			</Flex>
			{adding && (
				<QuickAdd
					kind={adding}
					onClose={() => setAdding(null)}
					onAdded={doc => onAdded(adding, doc)}
				/>
			)}
		</Layout>
	);
};

/** A service gets DiziCashier's short service page; a product the full product page. */
const ProductForm: FC<{ id?: string }> = ({ id }) => {
	const params = useSearchParams();
	const copyId = !id ? params.get('copy') : null;
	const source = id || copyId;
	const doc = useGetByIdQuery({ path: 'items', id: source! }, { skip: !source });
	if (source && !doc.data?._id && doc.isLoading) return null;
	const service = source ? doc.data?.kind === 'service' : params.get('kind') === 'service';
	return service ? (
		<ServiceForm
			id={id}
			copyId={copyId}
		/>
	) : (
		<ProductEditor id={id} />
	);
};

export default ProductForm;
