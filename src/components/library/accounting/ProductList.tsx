'use client';

import { FC, Fragment, useEffect, useMemo, useState } from 'react';
import { Box, Button, Flex, Input, Menu, Portal, Skeleton, Switch, Table, Text } from '@chakra-ui/react';
import { ChevronDown, ChevronRight, Copy, Eye, MoreVertical, Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Layout } from '@/components/library';
import { useAppDispatch, useAppSelector } from '../hooks';
import { setCurrentPath, updateTable } from '../store/slices/tableSlice';
import ResultContainer from '../components/table/table-components/pagination/ResultContainer';
import { PromptDialog } from '@/components/library/modals';
import { Dropdown, ErrorState } from '@/components/library/cl';
import { useDeleteByIdMutation, useGetAllQuery, useUpdateByIdMutation } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { isOnSite, statusFor, useProducts, variantLabel, type ProductRow } from './catalog';
import { money } from './productTools';

/**
 * HK-23: the product (and service) list in DiziCashier's layout. Filters: name / code / barcode, category, price range.
 * Columns: image, name, barcode, category, price, tax, in stock, Show on site (the item's status, D10), status, action.
 * A product with variants opens (the arrow) into its variants: image, colour / size, sku, barcode, price and stock.
 */

const HEAD_CSS = { '& th': { color: 'fg.muted', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', whiteSpace: 'nowrap', py: 2, h: '36px', borderBottomWidth: 0 } };

const Thumb: FC<{ src?: string; size?: number }> = ({ src, size = 36 }) =>
	src ? (
		// eslint-disable-next-line @next/next/no-img-element
		<img
			src={src}
			alt=''
			loading='lazy'
			style={{ width: size, height: size, objectFit: 'cover', borderRadius: 4, background: 'rgba(0,0,0,.05)' }}
		/>
	) : (
		<Box
			w={`${size}px`}
			h={`${size}px`}
			rounded='sm'
			bg='bg.muted'
		/>
	);

/** The price, with the live discount's price under it (backend lib/discounts/engine.ts). */
const Price: FC<{ price: number; sale?: number | null; pct?: number }> = ({ price, sale, pct }) => (
	<Table.Cell textAlign='right' fontVariantNumeric='tabular-nums'>
		{sale != null && Number(pct) > 0 ? (
			<>
				<Text as='span' color='fg.muted' textDecoration='line-through' fontSize='xs'>{money(price)}</Text>
				<Text>{money(sale)} <Text as='span' color='green.600' fontSize='xs'>−{Number(pct)}%</Text></Text>
			</>
		) : (
			money(price)
		)}
	</Table.Cell>
);

const StatusTag: FC<{ status: string }> = ({ status }) => (
	<Text
		as='span'
		fontSize='xs'
		px={2}
		py='1px'
		rounded='full'
		bg={status === 'published' ? 'green.subtle' : status === 'archived' ? 'bg.emphasized' : 'orange.subtle'}
		color={status === 'published' ? 'green.fg' : status === 'archived' ? 'fg.muted' : 'orange.fg'}>
		{status || '—'}
	</Text>
);

const ProductList: FC<{ service?: boolean }> = ({ service }) => {
	const router = useRouter();
	const params = useSearchParams();
	const isService = service || params.get('kind') === 'service';
	const [search, setSearch] = useState('');
	const [category, setCategory] = useState('');
	const [from, setFrom] = useState('');
	const [to, setTo] = useState('');
	// Paging is the table slice's: the same bottom bar (total, pages, page size) every Mint list uses.
	const dispatch = useAppDispatch();
	const { page, limit } = useAppSelector((st: any) => st.table);
	useEffect(() => {
		dispatch(setCurrentPath('items'));
	}, []); // eslint-disable-line react-hooks/exhaustive-deps
	const [open, setOpen] = useState<Record<string, boolean>>({});
	const [busy, setBusy] = useState<string | null>(null);
	const [removing, setRemoving] = useState<ProductRow | null>(null);
	const [debounced, setDebounced] = useState('');

	useEffect(() => {
		const t = setTimeout(() => setDebounced(search.trim()), 300);
		return () => clearTimeout(t);
	}, [search]);
	useEffect(() => {
		dispatch(updateTable({ page: 1 }));
	}, [debounced, category, from, to, isService]); // eslint-disable-line react-hooks/exhaustive-deps

	const filters: Record<string, any> = isService ? { kind: 'service' } : { kind_ne: 'service' };
	if (category) filters.categories = category;
	if (from) filters.price_gte = from;
	if (to) filters.price_lte = to;

	const list = useGetAllQuery({ path: 'items', page, limit: Number(limit) || 25, search: debounced, sort: '-createdAt', filters });
	const cats = useGetAllQuery({ path: 'categories', limit: 500, sort: 'name' });
	const categories = useMemo(() => ((cats.data?.doc as any[]) || []).map(c => ({ value: String(c._id), label: String(c.name) })), [cats.data]);
	const catName = useMemo(() => new Map(categories.map(c => [c.value, c.label])), [categories]);
	const taxes = useGetAllQuery({ path: 'taxes', limit: 200 });
	const taxName = useMemo(() => new Map(((taxes.data?.doc as any[]) || []).map(t => [String(t._id), `${t.name}`])), [taxes.data]);

	const { rows, stock } = useProducts(list.data?.doc);
	const total: number = list.data?.totalDocs || 0;

	const [update] = useUpdateByIdMutation();
	const [remove, removal] = useDeleteByIdMutation();

	const toggle = async (p: ProductRow, on: boolean) => {
		setBusy(p._id);
		const res: any = await update({ path: 'items', id: p._id, body: { status: statusFor(on) } });
		setBusy(null);
		if (res?.error) toaster.create({ title: 'Couldn’t change Show on site', description: `${p.name} stays as it was.`, type: 'error' });
		else toaster.create({ title: on ? `${p.name} is on the website` : `${p.name} is hidden from the website`, type: 'success' });
	};

	const confirmRemove = async () => {
		if (!removing) return;
		const res: any = await remove({ path: 'items', id: removing._id });
		if (res?.error) toaster.create({ title: 'Couldn’t delete', description: res.error?.data?.message || 'Try again.', type: 'error' });
		else toaster.create({ title: `${removing.name} deleted`, type: 'success' });
		setRemoving(null);
	};

	const heading = isService ? 'Service List' : 'Product List';
	const cols = isService ? 4 : 10;

	return (
		<Layout
			title={heading}
			path={isService ? 'items?kind=service' : 'items'}>
			<Flex
				direction='column'
				gap={5}
				pb={16}>
				<Flex
					gap={3}
					wrap='wrap'
					align='flex-end'>
					<Box>
						<Text fontSize='xs' color='fg.muted' mb={1}>
							{isService ? 'Service name or code' : 'Product name, code or barcode'}
						</Text>
						<Input
							size='sm'
							w='260px'
							placeholder={isService ? 'Service name or code' : 'Product name, code or barcode'}
							value={search}
							onChange={e => setSearch(e.target.value)}
						/>
					</Box>
					<Box w='220px'>
						<Text fontSize='xs' color='fg.muted' mb={1}>Category</Text>
						<Dropdown
							size='sm'
							value={category}
							onChange={setCategory}
							placeholder='Any category'
							items={[{ value: '', label: 'Any category' }, ...categories]}
						/>
					</Box>
					<Box>
						<Text fontSize='xs' color='fg.muted' mb={1}>Selling price</Text>
						<Flex gap={2}>
							<Input size='sm' w='110px' type='number' min={0} placeholder='Starts from' value={from} onChange={e => setFrom(e.target.value)} />
							<Input size='sm' w='110px' type='number' min={0} placeholder='To' value={to} onChange={e => setTo(e.target.value)} />
						</Flex>
					</Box>
					<Box flex='1' />
					<Button
						size='sm'
						onClick={() => router.push(isService ? '/product-form?kind=service' : '/product-form')}>
						<Plus size={15} /> Add {isService ? 'Service' : 'Product'}
					</Button>
				</Flex>

				{list.isError ? (
					<ErrorState
						message={`Couldn’t load the ${isService ? 'services' : 'products'}`}
						onRetry={() => list.refetch()}
					/>
				) : (
					<Table.Root size='sm'>
						<Table.Header>
							<Table.Row
								bg='bg.muted'
								css={HEAD_CSS}>
								{isService ? (
									<>
										<Table.ColumnHeader>Service Name</Table.ColumnHeader>
										<Table.ColumnHeader>Tax Category</Table.ColumnHeader>
										<Table.ColumnHeader textAlign='right'>Price</Table.ColumnHeader>
									</>
								) : (
									<>
										<Table.ColumnHeader w='36px' />
										<Table.ColumnHeader w='60px'>Image</Table.ColumnHeader>
										<Table.ColumnHeader>Product Name</Table.ColumnHeader>
										<Table.ColumnHeader>Barcode</Table.ColumnHeader>
										<Table.ColumnHeader>Category</Table.ColumnHeader>
										<Table.ColumnHeader textAlign='right'>Selling Price</Table.ColumnHeader>
										<Table.ColumnHeader>Tax</Table.ColumnHeader>
										<Table.ColumnHeader textAlign='right'>In Stock</Table.ColumnHeader>
										<Table.ColumnHeader>Show on site</Table.ColumnHeader>
										<Table.ColumnHeader>Status</Table.ColumnHeader>
									</>
								)}
								<Table.ColumnHeader textAlign='right'>Action</Table.ColumnHeader>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{list.isLoading &&
								[0, 1, 2, 3].map(i => (
									<Table.Row key={i}>
										<Table.Cell colSpan={cols}>
											<Skeleton h='36px' />
										</Table.Cell>
									</Table.Row>
								))}
							{!list.isLoading && rows.length === 0 && (
								<Table.Row>
									<Table.Cell colSpan={cols} textAlign='center' color='fg.muted' py={6}>
										No {isService ? 'services' : 'products'} match these filters.
									</Table.Cell>
								</Table.Row>
							)}
							{rows.map(p => {
								const expanded = !!open[p._id];
								return (
									<Fragment key={p._id}>
										<Table.Row _hover={{ bg: 'bg.subtle' }}>
											{isService ? (
												<>
													<Table.Cell>
														<Text fontWeight='500' cursor='pointer' _hover={{ textDecoration: 'underline' }} onClick={() => router.push(`/product-form/${p._id}`)}>{p.name}</Text>
													</Table.Cell>
													<Table.Cell>{taxName.get(p.saleTax) || '--'}</Table.Cell>
													<Price price={p.price} sale={p.raw?.salePrice} pct={p.raw?.discountPercent} />
												</>
											) : (
												<>
											<Table.Cell>
												{p.hasVariant && (
													<Box
														as='button'
														aria-label={expanded ? 'Hide variants' : 'Show variants'}
														onClick={() => setOpen(o => ({ ...o, [p._id]: !o[p._id] }))}
														cursor='pointer'
														display='inline-flex'>
														{expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
													</Box>
												)}
											</Table.Cell>
											<Table.Cell><Thumb src={p.image} /></Table.Cell>
											<Table.Cell>
												<Text fontWeight='500' cursor='pointer' _hover={{ textDecoration: 'underline' }} onClick={() => router.push(`/product-view/${p._id}`)}>{p.name}</Text>
												{p.hasVariant && (
													<Text fontSize='xs' color='fg.muted'>{p.variants.length} variants</Text>
												)}
											</Table.Cell>
											<Table.Cell>{p.barcode || '--'}</Table.Cell>
											<Table.Cell>{p.categories.map(c => catName.get(c)).filter(Boolean).join(', ') || '--'}</Table.Cell>
											<Price price={p.price} sale={p.raw?.salePrice} pct={p.raw?.discountPercent} />
											<Table.Cell>{taxName.get(p.saleTax) || '--'}</Table.Cell>
											{!isService && (
												<Table.Cell textAlign='right' fontVariantNumeric='tabular-nums'>
													{stock.isLoading ? '…' : money(p.inStock)}
												</Table.Cell>
											)}
											<Table.Cell>
												<Switch.Root
													size='sm'
													checked={isOnSite(p.status)}
													disabled={busy === p._id}
													onCheckedChange={e => toggle(p, e.checked)}>
													<Switch.HiddenInput aria-label={`Show ${p.name} on site`} />
													<Switch.Control />
												</Switch.Root>
											</Table.Cell>
											<Table.Cell><StatusTag status={p.status} /></Table.Cell>
												</>
											)}
											<Table.Cell textAlign='right'>
												<Menu.Root positioning={{ placement: 'bottom-end' }}>
													<Menu.Trigger asChild>
														<Button size='xs' variant='ghost' aria-label={`Actions for ${p.name}`}>
															<MoreVertical size={16} />
														</Button>
													</Menu.Trigger>
													<Portal>
														<Menu.Positioner>
															<Menu.Content minW='150px'>
																<Menu.Item value='view' onClick={() => router.push(`/product-view/${p._id}`)}>
																	<Eye size={14} /> View
																</Menu.Item>
																<Menu.Item value='edit' onClick={() => router.push(`/product-form/${p._id}`)}>
																	<Pencil size={14} /> Edit
																</Menu.Item>
																<Menu.Item value='duplicate' onClick={() => router.push(`/product-form?copy=${p._id}${isService ? '&kind=service' : ''}`)}>
																	<Copy size={14} /> Duplicate
																</Menu.Item>
																{!isService && (
																	<Menu.Item value='barcode' onClick={() => router.push(`/products/barcode?search=${encodeURIComponent(p.name)}`)}>
																		<Printer size={14} /> Print barcode
																	</Menu.Item>
																)}
																<Menu.Item value='delete' color='fg.error' onClick={() => setRemoving(p)}>
																	<Trash2 size={14} /> Delete
																</Menu.Item>
															</Menu.Content>
														</Menu.Positioner>
													</Portal>
												</Menu.Root>
											</Table.Cell>
										</Table.Row>
										{expanded &&
											p.variants.map(v => (
												<Table.Row key={v.key} bg='bg.subtle'>
													<Table.Cell />
													<Table.Cell><Thumb src={v.image} size={30} /></Table.Cell>
													<Table.Cell>
														<Text fontSize='sm'>{variantLabel(v)}</Text>
														{v.sku && <Text fontSize='xs' color='fg.muted'>SKU {v.sku}</Text>}
													</Table.Cell>
													<Table.Cell>{v.barcode || '--'}</Table.Cell>
													<Table.Cell />
													<Price price={v.price} sale={v.raw?.salePrice} pct={p.raw?.discountPercent} />
													<Table.Cell />
													{!isService && <Table.Cell textAlign='right' fontVariantNumeric='tabular-nums'>{money(v.inStock)}</Table.Cell>}
													<Table.Cell colSpan={3} />
												</Table.Row>
											))}
									</Fragment>
								);
							})}
						</Table.Body>
					</Table.Root>
				)}

				<ResultContainer data={{ totalDocs: total, totalPages: Math.max(1, Math.ceil(total / (Number(limit) || 25))) }} />
			</Flex>

			<PromptDialog
				open={!!removing}
				onClose={() => setRemoving(null)}
				onConfirm={confirmRemove}
				title={`Delete ${isService ? 'service' : 'product'}?`}
				subject={removing?.name}
				description='It is removed from the list and the website. Sales and purchases already made keep their lines.'
				loading={removal.isLoading}
			/>
		</Layout>
	);
};

export default ProductList;
