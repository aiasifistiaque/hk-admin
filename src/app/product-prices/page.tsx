'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Box, Button, Flex, Heading, IconButton, Input, Skeleton, Table, Text } from '@chakra-ui/react';
import { ArrowDown, ArrowUp, ArrowUpDown, RefreshCw, Tags } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton, Layout } from '@/components/library';
import { Dropdown, ErrorState } from '@/components/library/cl';
import { styles } from '@/components/library/config';
import { useGetAllQuery, useLazyGetByIdQuery, useUpdateByIdMutation } from '@/components/library/store';
import { useGetAccountingLinesQuery, type AccLine } from '@/components/library/store/services/accountingApi';
import { toaster } from '@/components/ui/toaster';
import { useAppDispatch, useAppSelector } from '@/components/library/hooks';
import { setCurrentPath, updateTable } from '@/components/library/store/slices/tableSlice';
import { sizes } from '@/components/library/config';
import ResultContainer from '@/components/library/components/table/table-components/pagination/ResultContainer';
import { money, num } from '@/components/library/accounting/productTools';

/**
 * HK Accounting's Change Products Price (DiziCashier's /changeitemsprice): the items — one row per variant — in a
 * table with their selling price in a box each (GET /api/accounting/lines). Change any number of them across pages and filters, press Review to see the
 * changed ones (name and new amount), then Save writes them all. DiziCashier's layout, Mint's look.
 */

// Same quiet header as the Product List: theme's muted surface, one line.
const HEAD_CSS = { '& th': { color: 'fg.muted', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', whiteSpace: 'nowrap', py: 2, h: '36px', borderBottomWidth: 0 } };
const ROW_CSS = { '&:nth-of-type(even)': { bg: 'bg.subtle' } };
const idOf = (x: any) => String(x?._id ?? x ?? '');

type Change = { product: any; value: string };
type SortKey = 'name' | 'barcode' | 'inStock' | 'price';
const titleOf = (p: AccLine) => (p.variantName ? `${p.name} — ${p.variantName}` : p.name);

const SortHead: FC<{ label: string; k: SortKey; sort: string; onSort: (s: string) => void; end?: boolean }> = ({ label, k, sort, onSort, end }) => {
	const on = sort === k || sort === `-${k}`;
	const Icon = !on ? ArrowUpDown : sort.startsWith('-') ? ArrowDown : ArrowUp;
	return (
		<Table.ColumnHeader textAlign={end ? 'right' : undefined}>
			<Box
				as='button'
				display='inline-flex'
				alignItems='center'
				gap={1}
				cursor='pointer'
				onClick={() => onSort(sort === k ? `-${k}` : k)}>
				{label}
				<Icon
					size={12}
					opacity={on ? 1 : 0.6}
				/>
			</Box>
		</Table.ColumnHeader>
	);
};

const ProductPricesPage: FC = () => {
	const router = useRouter();
	const [text, setText] = useState('');
	const [search, setSearch] = useState('');
	const [category, setCategory] = useState('');
	const [brand, setBrand] = useState('');
	const [sort, setSort] = useState('name');
	// Paging is the table slice's, so the bottom bar is the same one every Mint list uses.
	const dispatch = useAppDispatch();
	const { page, limit: rawLimit } = useAppSelector((st: any) => st.table);
	const limit = Number(rawLimit) || 25;
	const setPage = (p: number) => dispatch(updateTable({ page: p }));
	useEffect(() => {
		dispatch(setCurrentPath('product-prices'));
	}, []); // eslint-disable-line react-hooks/exhaustive-deps
	const [changes, setChanges] = useState<Record<string, Change>>({});
	const [reviewing, setReviewing] = useState(false);
	const [saving, setSaving] = useState(false);
	const [update] = useUpdateByIdMutation();
	const [fetchItem] = useLazyGetByIdQuery();

	// Type-ahead: wait for a pause before asking again.
	useEffect(() => {
		const t = setTimeout(() => setSearch(text.trim()), 350);
		return () => clearTimeout(t);
	}, [text]);
	useEffect(() => {
		setPage(1);
	}, [search, category, brand]); // eslint-disable-line react-hooks/exhaustive-deps

	// Name, barcode and SKU are matched by the lines route; category and brand come from the items themselves.
	const list = useGetAccountingLinesQuery({ kind: 'sale', search, limit: 5000 });
	const items = useGetAllQuery({ path: 'items', limit: 5000 });
	const cats = useGetAllQuery({ path: 'categories', limit: 1000, sort: 'name' });
	const brands = useGetAllQuery({ path: 'brands', limit: 1000, sort: 'name' });
	const categoryItems = useMemo(() => ((cats.data?.doc as any[]) || []).map(c => ({ value: idOf(c), label: String(c.name) })), [cats.data]);
	const brandItems = useMemo(() => ((brands.data?.doc as any[]) || []).map(b => ({ value: idOf(b), label: String(b.name) })), [brands.data]);
	const itemInfo = useMemo(
		() => new Map(((items.data?.doc as any[]) || []).map(it => [idOf(it), { categories: ((it.categories || []) as any[]).map(idOf), brand: idOf(it.brand) }])),
		[items.data],
	);
	const refresh = () => {
		list.refetch();
		items.refetch();
	};
	const { data: settings } = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const currency = settings?.doc?.[0]?.currency || '৳';

	const all: AccLine[] = useMemo(() => {
		const rows: AccLine[] = list.data?.doc || [];
		if (!category && !brand) return rows;
		return rows.filter(r => {
			const info = itemInfo.get(r.item);
			return (!category || !!info?.categories.includes(category)) && (!brand || info?.brand === brand);
		});
	}, [list.data, category, brand, itemInfo]);
	const sorted = useMemo(() => {
		const key = sort.replace(/^-/, '') as SortKey;
		const dir = sort.startsWith('-') ? -1 : 1;
		const val = (p: AccLine) => (key === 'name' ? titleOf(p).toLowerCase() : key === 'barcode' ? p.barcode || '' : key === 'inStock' ? num(p.inStock) : num(p.price));
		return [...all].sort((a, b) => (val(a) < val(b) ? -dir : val(a) > val(b) ? dir : 0));
	}, [all, sort]);
	const total = sorted.length;
	const pages = Math.max(1, Math.ceil(total / limit));
	useEffect(() => {
		if (page > pages) setPage(pages);
	}, [page, pages]); // eslint-disable-line react-hooks/exhaustive-deps
	const rows: AccLine[] = sorted.slice((page - 1) * limit, page * limit);
	const filtering = !!(search || category || brand);

	const valueOf = (p: AccLine) => changes[p.key]?.value ?? String(num(p.price));
	const edit = (p: AccLine, value: string) =>
		setChanges(c => {
			const next = { ...c };
			if (value !== '' && num(value) === num(p.price)) delete next[p.key];
			else next[p.key] = { product: p, value };
			return next;
		});

	const changed = Object.values(changes);
	const invalid = changed.filter(c => c.value.trim() === '' || !(num(c.value) >= 0) || isNaN(Number(c.value)));

	const review = () => {
		if (!changed.length) {
			toaster.create({ title: 'No price changed', description: 'Type a new price in a product’s box first.', type: 'info' });
			return;
		}
		if (invalid.length) {
			toaster.create({ title: 'Check the prices', description: `${titleOf(invalid[0].product)} needs a price of 0 or more.`, type: 'error' });
			return;
		}
		setReviewing(true);
	};

	const save = async () => {
		setSaving(true);
		const failed: string[] = [];
		let done = 0;
		// A plain item takes the price itself; a variant's price lives in the item's variant list, so that is sent back whole.
		for (const c of changed) {
			const p: AccLine = c.product;
			const price = num(c.value);
			let res: any;
			if (!p.variantId) res = await update({ path: 'items', id: p.item, body: { price } });
			else {
				const item: any = await fetchItem({ path: 'items', id: p.item }).unwrap().catch(() => null);
				const variants: any[] = item?.variant || [];
				if (!variants.some(v => String(v._id) === p.variantId)) res = { error: true };
				else res = await update({ path: 'items', id: p.item, body: { variant: variants.map(v => (String(v._id) === p.variantId ? { ...v, price } : v)) } });
			}
			if (res?.error) failed.push(titleOf(p));
			else done++;
		}
		setSaving(false);
		if (failed.length) {
			setChanges(c => Object.fromEntries(Object.entries(c).filter(([, v]) => failed.includes(titleOf(v.product)))));
			toaster.create({
				title: done ? `${done} price${done === 1 ? '' : 's'} saved, ${failed.length} not` : 'Prices not saved',
				description: `Couldn’t save ${failed.slice(0, 3).join(', ')}${failed.length > 3 ? '…' : ''}. Try again.`,
				type: 'error',
			});
			return;
		}
		setChanges({});
		setReviewing(false);
		toaster.create({ title: `${done} price${done === 1 ? '' : 's'} saved`, type: 'success' });
	};

	return (
		<Layout
			title='Change Products Price'
			path='products/prices'>
			<Flex
				direction='column'
				gap={5}
				pb='140px'>
				<Heading
					as='h2'
					size='md'
					fontWeight='600'>
					Product List
				</Heading>
				<Flex
					gap={3}
					wrap='wrap'
					align='flex-end'>
					<Box>
						<Text
							fontSize='xs'
							color='fg.muted'
							mb={1}>
							Search
						</Text>
						<Flex gap={2}>
							<Input
								size='sm'
								w='300px'
								placeholder='Product name, barcode or SKU'
								value={text}
								onChange={e => setText(e.target.value)}
							/>
							<IconButton
								size='sm'
								variant='outline'
								aria-label='Refresh'
								title='Refresh'
								loading={list.isFetching || items.isFetching}
								onClick={refresh}>
								<RefreshCw size={15} />
							</IconButton>
						</Flex>
					</Box>
					<Box w='220px'>
						<Text
							fontSize='xs'
							color='fg.muted'
							mb={1}>
							Category
						</Text>
						<Dropdown
							size='sm'
							value={category}
							onChange={setCategory}
							placeholder='Any category'
							items={[{ value: '', label: 'Any category' }, ...categoryItems]}
						/>
					</Box>
					<Box w='220px'>
						<Text
							fontSize='xs'
							color='fg.muted'
							mb={1}>
							Brand
						</Text>
						<Dropdown
							size='sm'
							value={brand}
							onChange={setBrand}
							placeholder='Any brand'
							items={[{ value: '', label: 'Any brand' }, ...brandItems]}
						/>
					</Box>
				</Flex>

				{list.isError ? (
					<ErrorState
						message='Couldn’t load the products'
						onRetry={() => list.refetch()}
					/>
				) : (
					<Table.Root size='sm'>
						<Table.Header>
							<Table.Row
								bg='bg.muted'
								css={HEAD_CSS}>
								<SortHead
									label='Product Name'
									k='name'
									sort={sort}
									onSort={setSort}
								/>
								<SortHead
									label='Barcode'
									k='barcode'
									sort={sort}
									onSort={setSort}
								/>
								<SortHead
									label='In Stock'
									k='inStock'
									sort={sort}
									onSort={setSort}
									end
								/>
								<SortHead
									label={`Selling Price (${currency})`}
									k='price'
									sort={sort}
									onSort={setSort}
									end
								/>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{list.isLoading || (items.isLoading && (!!category || !!brand))
								? [0, 1, 2].map(i => (
										<Table.Row key={i}>
											<Table.Cell colSpan={4}>
												<Skeleton h='28px' />
											</Table.Cell>
										</Table.Row>
								  ))
								: rows.length === 0 && (
										<Table.Row>
											<Table.Cell
												colSpan={4}
												textAlign='center'
												color='fg.muted'
												py={6}>
												{filtering ? 'No products match these filters.' : 'No products yet.'}
											</Table.Cell>
										</Table.Row>
								  )}
							{!list.isLoading &&
								!(items.isLoading && (!!category || !!brand)) &&
								rows.map(p => {
									const isChanged = !!changes[p.key];
									return (
										<Table.Row
											key={p.key}
											css={ROW_CSS}>
											<Table.Cell>{titleOf(p)}</Table.Cell>
											<Table.Cell>{p.barcode || ''}</Table.Cell>
											<Table.Cell
												textAlign='right'
												fontVariantNumeric='tabular-nums'
												whiteSpace='nowrap'>
												{money(p.inStock)} {p.unit || ''}
											</Table.Cell>
											<Table.Cell
												textAlign='right'
												w='190px'>
												<Input
													size='sm'
													type='number'
													min={0}
													step='any'
													textAlign='right'
													fontVariantNumeric='tabular-nums'
													aria-label={`Selling price of ${titleOf(p)}`}
													borderColor={isChanged ? 'accent.solid' : undefined}
													value={valueOf(p)}
													onChange={e => edit(p, e.target.value)}
												/>
											</Table.Cell>
										</Table.Row>
									);
								})}
						</Table.Body>
					</Table.Root>
				)}

			</Flex>

			{/* Floating action bar: sits just above Mint's pagination bar. */}
			<Flex
				position='fixed'
				bottom='64px'
				left={{ base: 0, md: sizes.HOME_NAV_LEFT }}
				w={{ base: '100vw', md: sizes.HOME_NAV_MAX_WIDTH }}
				maxW='100%'
				justify='center'
				pointerEvents='none'
				zIndex={6}
				px={4}>
				<Flex
					pointerEvents='auto'
					align='center'
					gap={4}
					px={4}
					py={2}
					bg='bg.panel'
					borderWidth='1px'
					borderColor='border'
					rounded='lg'
					shadow='lg'>
					<Text
						fontSize='sm'
						color={changed.length ? 'fg' : 'fg.muted'}
						whiteSpace='nowrap'>
						{changed.length ? `${changed.length} price${changed.length === 1 ? '' : 's'} changed` : 'No prices changed yet'}
					</Text>
					<Button
						size='sm'
						variant='outline'
						onClick={() => (changed.length ? setChanges({}) : router.push('/items'))}>
						Cancel
					</Button>
					<Button
						size='sm'
						disabled={!changed.length}
						onClick={review}>
						Review
					</Button>
				</Flex>
			</Flex>

			<ResultContainer data={{ totalDocs: total, totalPages: pages }} />

			<Dialog
				isOpen={reviewing}
				onClose={() => !saving && setReviewing(false)}
				forceModal>
				<DialogHeader
					divider
					icon={<Tags size={17} strokeWidth={1.75} />}
					description={`Total Items: ${changed.length}`}>
					Items
				</DialogHeader>
				<DialogCloseButton />
				<DialogBody>
					<Table.Root size='sm'>
						<Table.Header>
							<Table.Row
								bg='bg.muted'
								css={HEAD_CSS}>
								<Table.ColumnHeader>Name</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='right'>Was ({currency})</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='right'>Amount ({currency})</Table.ColumnHeader>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{changed.map(c => (
								<Table.Row
									key={c.product.key}
									css={ROW_CSS}>
									<Table.Cell>{titleOf(c.product)}</Table.Cell>
									<Table.Cell
										textAlign='right'
										color='fg.muted'
										fontVariantNumeric='tabular-nums'>
										{money(c.product.price)}
									</Table.Cell>
									<Table.Cell
										textAlign='right'
										fontWeight='600'
										fontVariantNumeric='tabular-nums'>
										{money(c.value)}
									</Table.Cell>
								</Table.Row>
							))}
						</Table.Body>
					</Table.Root>
				</DialogBody>
				<DialogFooter>
					<DiscardButton
						onClick={() => setReviewing(false)}
						disabled={saving}>
						Cancel
					</DiscardButton>
					<Button
						{...(styles.MODAL_BUTTON as any)}
						loading={saving}
						onClick={save}>
						Save
					</Button>
				</DialogFooter>
			</Dialog>
		</Layout>
	);
};

export default ProductPricesPage;
