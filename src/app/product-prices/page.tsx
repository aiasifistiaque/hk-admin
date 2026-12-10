'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Box, Button, Flex, Input, Skeleton, Table, Text } from '@chakra-ui/react';
import { ArrowDown, ArrowUp, ArrowUpDown, Tags } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton, Layout } from '@/components/library';
import { Dropdown, ErrorState } from '@/components/library/cl';
import { styles } from '@/components/library/config';
import { useGetAllQuery, useUpdateByIdMutation } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { money, num, priceFromWithTax, priceWithTax, rateMap, unitOf } from '@/components/library/accounting/productTools';

/**
 * Mint Accounting's Change Products Price (DiziCashier's /changeitemsprice): the products in a table with their
 * "Selling Price + Tax" in a box each. Change any number of them across pages and filters, press Review to see the
 * changed ones (name and new amount), then Save writes them all. DiziCashier's layout, Mint's look.
 */

const HEAD_CSS = { '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', py: 2, h: '36px', borderBottomWidth: 0 } };
const ROW_CSS = { '&:nth-of-type(even)': { bg: 'bg.subtle' } };
const PER_PAGE = ['10', '25', '50', '100'];

type Change = { product: any; value: string };
type SortKey = 'name' | 'barcode' | 'category' | 'inStock' | 'sellingPrice';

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
	const [name, setName] = useState('');
	const [barcode, setBarcode] = useState('');
	const [search, setSearch] = useState('');
	const [code, setCode] = useState('');
	const [category, setCategory] = useState('');
	const [sort, setSort] = useState('name');
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState('50');
	const [changes, setChanges] = useState<Record<string, Change>>({});
	const [reviewing, setReviewing] = useState(false);
	const [saving, setSaving] = useState(false);
	const [update] = useUpdateByIdMutation();

	// Type-ahead: wait for a pause before asking again.
	useEffect(() => {
		const t = setTimeout(() => {
			setSearch(name.trim());
			setCode(barcode.trim());
			setPage(1);
		}, 350);
		return () => clearTimeout(t);
	}, [name, barcode]);

	const filters: Record<string, string> = { kind: 'product' };
	if (category) filters.category = category;
	if (code) filters.barcode = code;
	const list = useGetAllQuery({ path: 'products', page, limit: Number(limit), sort, search, filters });
	const categories = useGetAllQuery({ path: 'product-categories', limit: 1000, sort: 'name' });
	const taxes = useGetAllQuery({ path: 'tax-categories', limit: 1000 });
	const { data: settings } = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const currency = settings?.doc?.[0]?.currency || '৳';

	const rates = useMemo(() => rateMap(taxes.data?.doc), [taxes.data]);
	const rows: any[] = list.data?.doc || [];
	const total = num(list.data?.totalDocs ?? rows.length);
	const pages = Math.max(1, num(list.data?.totalPages) || 1);

	const valueOf = (p: any) => changes[p._id]?.value ?? String(priceWithTax(p, rates));
	const edit = (p: any, value: string) =>
		setChanges(c => {
			const next = { ...c };
			if (value !== '' && num(value) === priceWithTax(p, rates)) delete next[p._id];
			else next[p._id] = { product: p, value };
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
			toaster.create({ title: 'Check the prices', description: `${invalid[0].product.name} needs a price of 0 or more.`, type: 'error' });
			return;
		}
		setReviewing(true);
	};

	const save = async () => {
		setSaving(true);
		const failed: string[] = [];
		let done = 0;
		for (const c of changed) {
			const res: any = await update({
				path: 'products',
				id: c.product._id,
				body: { sellingPrice: priceFromWithTax(c.product, num(c.value), rates) },
			});
			if (res?.error) failed.push(c.product.name);
			else done++;
		}
		setSaving(false);
		if (failed.length) {
			setChanges(c => Object.fromEntries(Object.entries(c).filter(([, v]) => failed.includes(v.product.name))));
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

	const categoryItems = [{ value: '', label: 'All categories' }, ...(categories.data?.doc || []).map((c: any) => ({ value: String(c._id), label: c.name }))];

	return (
		<Layout
			title='Change Products Price'
			path='products/prices'>
			<Flex
				direction='column'
				gap={5}
				pb={10}>
				<Flex
					gap={3}
					wrap='wrap'>
					<Input
						size='sm'
						maxW='220px'
						placeholder='Product Name'
						value={name}
						onChange={e => setName(e.target.value)}
					/>
					<Input
						size='sm'
						maxW='220px'
						placeholder='Barcode'
						value={barcode}
						onChange={e => setBarcode(e.target.value)}
					/>
					<Box
						flex='1'
						minW='200px'
						maxW='520px'>
						<Dropdown
							size='sm'
							value={category}
							onChange={v => {
								setCategory(v);
								setPage(1);
							}}
							placeholder='Category'
							items={categoryItems}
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
								bg='accent.solid'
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
									label='Category'
									k='category'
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
									label={`Selling Price + Tax (${currency})`}
									k='sellingPrice'
									sort={sort}
									onSort={setSort}
									end
								/>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{list.isLoading || taxes.isLoading
								? [0, 1, 2].map(i => (
										<Table.Row key={i}>
											<Table.Cell colSpan={5}>
												<Skeleton h='28px' />
											</Table.Cell>
										</Table.Row>
								  ))
								: rows.length === 0 && (
										<Table.Row>
											<Table.Cell
												colSpan={5}
												textAlign='center'
												color='fg.muted'
												py={6}>
												{search || code || category ? 'No products match these filters.' : 'No products yet.'}
											</Table.Cell>
										</Table.Row>
								  )}
							{!list.isLoading &&
								!taxes.isLoading &&
								rows.map(p => {
									const isChanged = !!changes[p._id];
									return (
										<Table.Row
											key={p._id}
											css={ROW_CSS}>
											<Table.Cell>{p.name}</Table.Cell>
											<Table.Cell>{p.barcode || ''}</Table.Cell>
											<Table.Cell>{p.category?.name || ''}</Table.Cell>
											<Table.Cell
												textAlign='right'
												fontVariantNumeric='tabular-nums'
												whiteSpace='nowrap'>
												{money(p.inStock)} {unitOf(p)}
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
													aria-label={`Selling price with tax of ${p.name}`}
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

				<Flex
					align='center'
					justify='space-between'
					gap={4}
					wrap='wrap'
					fontSize='sm'>
					<Text color='fg.muted'>
						Total Items: {total}
						{changed.length > 0 && (
							<Text
								as='span'
								ml={3}
								color='accent.solid'>
								{changed.length} changed
							</Text>
						)}
					</Text>
					<Flex
						align='center'
						gap={3}>
						{pages > 1 && (
							<Flex
								align='center'
								gap={2}>
								<Button
									size='xs'
									variant='outline'
									disabled={page <= 1}
									onClick={() => setPage(p => p - 1)}>
									Previous
								</Button>
								<Text color='fg.muted'>
									Page {page} of {pages}
								</Text>
								<Button
									size='xs'
									variant='outline'
									disabled={page >= pages}
									onClick={() => setPage(p => p + 1)}>
									Next
								</Button>
							</Flex>
						)}
						<Text color='fg.muted'>Items per page:</Text>
						<Box w='80px'>
							<Dropdown
								size='xs'
								value={limit}
								onChange={v => {
									setLimit(v);
									setPage(1);
								}}
								items={PER_PAGE.map(v => ({ value: v, label: v }))}
							/>
						</Box>
					</Flex>
				</Flex>

				<Flex
					gap={3}
					pt={4}
					borderTopWidth='1px'
					borderColor='border.muted'>
					<Button
						size='sm'
						onClick={review}>
						Review
					</Button>
					<Button
						size='sm'
						variant='outline'
						colorPalette='red'
						onClick={() => (changed.length ? setChanges({}) : router.push('/products'))}>
						Cancel
					</Button>
				</Flex>
			</Flex>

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
								bg='accent.solid'
								css={HEAD_CSS}>
								<Table.ColumnHeader>Name</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='right'>Was ({currency})</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='right'>Amount ({currency})</Table.ColumnHeader>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{changed.map(c => (
								<Table.Row
									key={c.product._id}
									css={ROW_CSS}>
									<Table.Cell>{c.product.name}</Table.Cell>
									<Table.Cell
										textAlign='right'
										color='fg.muted'
										fontVariantNumeric='tabular-nums'>
										{money(priceWithTax(c.product, rates))}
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
