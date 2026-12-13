'use client';

import { FC, ReactNode, useMemo } from 'react';
import { Box, Button, Flex, Grid, Skeleton, Table, Tabs, Text } from '@chakra-ui/react';
import { Copy, Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/library';
import { Crumbs, ErrorState } from '@/components/library/cl';
import { useGetAllQuery, useGetByIdQuery } from '@/components/library/store';
import RichTextValue from '../components/view/utils/render-view-item/RichTextValue';
import { HOME } from '../config/lib/constants/panel';
import { flatImages, isOnSite, useProducts, variantLabel } from './catalog';
import { money, num } from './productTools';
import ProductSeo from './ProductSeo';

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

const Fact: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
	<Box>
		<Text
			fontSize='xs'
			color='fg.muted'
			mb={0.5}>
			{label}
		</Text>
		<Text fontSize='sm'>{children || '--'}</Text>
	</Box>
);

const ProductDetail: FC<{ id: string }> = ({ id }) => {
	const router = useRouter();
	const doc = useGetByIdQuery({ path: 'items', id });
	const cats = useGetAllQuery({ path: 'categories', limit: 500, sort: 'name' });
	const taxes = useGetAllQuery({ path: 'taxes', limit: 200 });
	const units = useGetAllQuery({ path: 'units', limit: 500 });
	const brands = useGetAllQuery({ path: 'brands', limit: 500 });
	const { rows, stock } = useProducts(doc.data?._id ? [doc.data] : undefined);
	const p = rows[0];

	const nameOf = (q: any, ref: any) => {
		const key = String(ref?._id || ref || '');
		return ((q.data?.doc as any[]) || []).find(x => String(x._id) === key)?.name || '';
	};
	const d = doc.data;
	const isService = p?.kind === 'service';
	const images = useMemo(() => flatImages(d?.images), [d]);
	// The best live discount the backend worked out (lib/discounts/engine.ts): price stays the price typed.
	const disc = d?.discount && Number(d?.discountPercent) > 0 ? (d.discount as any) : null;
	const discEnds = disc?.endDate ? new Date(disc.endDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
	const variantSale = (id: string | null) => ((d?.variant || []) as any[]).find(x => String(x?._id) === String(id))?.salePrice;
	const catNames = useMemo(() => {
		const all = (cats.data?.doc as any[]) || [];
		return ((d?.categories || []) as any[]).map(c => all.find(x => String(x._id) === String(c?._id || c))?.name).filter(Boolean).join(', ');
	}, [cats.data, d]);

	return (
		<Layout
			title={p?.name || (isService ? 'Service' : 'Product')}
			path='items'>
			<Flex
				direction='column'
				gap={5}
				pb={16}
				maxW='1100px'>
				<Crumbs
					data={[
						{ href: HOME, title: 'Home' },
						{ href: isService ? '/product-list?kind=service' : '/product-list', title: isService ? 'Services' : 'Products' },
						{ href: '', title: p?.name || '…' },
					]}
				/>
				{doc.isError ? (
					<ErrorState
						message='Couldn’t load this product'
						onRetry={() => doc.refetch()}
					/>
				) : !p ? (
					<Skeleton h='240px' />
				) : (
					<>
						<Flex
							align='center'
							gap={3}
							wrap='wrap'>
							<Thumb
								src={p.image}
								size={56}
							/>
							<Box flex='1'>
								<Text
									fontSize='lg'
									fontWeight={600}>
									{p.name}
								</Text>
								<Text
									fontSize='xs'
									color='fg.muted'>
									{isOnSite(p.status) ? 'Shown on the website' : p.status === 'archived' ? 'Archived' : 'Hidden from the website'}
									{p.code ? ` · Code ${p.code}` : ''}
								</Text>
							</Box>
							<Button
								size='sm'
								variant='outline'
								onClick={() => router.push(`/product-form?copy=${p._id}${isService ? '&kind=service' : ''}`)}>
								<Copy size={15} /> Duplicate
							</Button>
							<Button
								size='sm'
								onClick={() => router.push(`/product-form/${p._id}`)}>
								<Pencil size={15} /> Edit
							</Button>
						</Flex>

						<Tabs.Root
							defaultValue='details'
							variant='line'
							size='sm'
							lazyMount>
							<Tabs.List>
								<Tabs.Trigger value='details'>Details</Tabs.Trigger>
								{!isService && <Tabs.Trigger value='variants'>Variants ({p.hasVariant ? p.variants.length : 0})</Tabs.Trigger>}
								<Tabs.Trigger value='seo'>SEO</Tabs.Trigger>
							</Tabs.List>

							<Tabs.Content value='details'>
								<Flex
									direction='column'
									gap={6}
									pt={4}>
									<Grid
										templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
										gap={5}>
										<Fact label='Selling price'>{money(p.price)}</Fact>
										{disc && (
											<Fact label='Discount'>
												{disc.name || 'Discount'} −{Number(d.discountPercent)}%
												{discEnds ? <Text as='span' color='fg.muted'>{` · ends ${discEnds}`}</Text> : null}
											</Fact>
										)}
										{disc && d?.salePrice != null && <Fact label='Discounted price'>{money(num(d.salePrice))}</Fact>}
										<Fact label='Buying price'>{p.buyPrice ? money(p.buyPrice) : ''}</Fact>
										<Fact label='Wholesale price'>{d?.wholesalePrice ? money(num(d.wholesalePrice)) : ''}</Fact>
										{!isService && <Fact label='In stock'>{stock.isLoading ? '…' : money(p.inStock)}</Fact>}
										<Fact label='Barcode'>{p.barcode}</Fact>
										<Fact label='SKU'>{p.sku}</Fact>
										<Fact label='Category'>{catNames}</Fact>
										<Fact label='Brand'>{nameOf(brands, d?.brand)}</Fact>
										<Fact label='Unit'>{nameOf(units, d?.unit)}</Fact>
										<Fact label='Sale tax'>{nameOf(taxes, d?.saleTax)}</Fact>
										<Fact label='Buy tax'>{nameOf(taxes, d?.buyTax)}</Fact>
										{!isService && <Fact label='Low-stock alert'>{d?.minStock ? String(d.minStock) : ''}</Fact>}
										<Fact label='Warranty'>{d?.warranty}</Fact>
									</Grid>

									{images.length > 0 && (
										<Box>
											<Text
												fontSize='xs'
												color='fg.muted'
												mb={2}>
												Images
											</Text>
											<Flex
												gap={2}
												wrap='wrap'>
												{images.map(src => (
													<Thumb
														key={src}
														src={src}
														size={88}
													/>
												))}
											</Flex>
										</Box>
									)}

									{d?.description && (
										<Box>
											<Text
												fontSize='xs'
												color='fg.muted'
												mb={1}>
												Description
											</Text>
											<RichTextValue value={d.description} />
										</Box>
									)}
								</Flex>
							</Tabs.Content>

							{!isService && (
								<Tabs.Content value='variants'>
									<Box
										pt={4}
										overflowX='auto'>
										{!p.hasVariant ? (
											<Text
												fontSize='sm'
												color='fg.muted'>
												This product has no variants. Edit it to add colours, sizes or other options.
											</Text>
										) : (
											<Table.Root size='sm'>
												<Table.Header>
													<Table.Row
														bg='bg.muted'
														css={HEAD_CSS}>
														<Table.ColumnHeader w='60px'>Image</Table.ColumnHeader>
														<Table.ColumnHeader>Variant</Table.ColumnHeader>
														<Table.ColumnHeader>SKU</Table.ColumnHeader>
														<Table.ColumnHeader>Barcode</Table.ColumnHeader>
														<Table.ColumnHeader textAlign='right'>Buying Price</Table.ColumnHeader>
														<Table.ColumnHeader textAlign='right'>Selling Price</Table.ColumnHeader>
														{disc && <Table.ColumnHeader textAlign='right'>Discounted</Table.ColumnHeader>}
														<Table.ColumnHeader textAlign='right'>In Stock</Table.ColumnHeader>
														<Table.ColumnHeader>By warehouse</Table.ColumnHeader>
													</Table.Row>
												</Table.Header>
												<Table.Body>
													{p.variants.map(v => (
														<Table.Row key={v.key}>
															<Table.Cell>
																<Thumb
																	src={v.image}
																	size={32}
																/>
															</Table.Cell>
															<Table.Cell fontWeight='500'>{variantLabel(v)}</Table.Cell>
															<Table.Cell>{v.sku || '--'}</Table.Cell>
															<Table.Cell>{v.barcode || '--'}</Table.Cell>
															<Table.Cell
																textAlign='right'
																fontVariantNumeric='tabular-nums'>
																{money(v.buyPrice)}
															</Table.Cell>
															<Table.Cell
																textAlign='right'
																fontVariantNumeric='tabular-nums'>
																{money(v.price)}
															</Table.Cell>
															{disc && (
																<Table.Cell
																	textAlign='right'
																	fontVariantNumeric='tabular-nums'>
																	{variantSale(v.id) != null ? money(num(variantSale(v.id))) : '--'}
																</Table.Cell>
															)}
															<Table.Cell
																textAlign='right'
																fontVariantNumeric='tabular-nums'>
																{stock.isLoading ? '…' : money(v.inStock)}
															</Table.Cell>
															<Table.Cell
																fontSize='xs'
																color='fg.muted'>
																{v.byWarehouse.filter(w => w.qty).map(w => `${w.name || 'Warehouse'}: ${money(w.qty)}`).join(' · ') || '--'}
															</Table.Cell>
														</Table.Row>
													))}
												</Table.Body>
											</Table.Root>
										)}
									</Box>
								</Tabs.Content>
							)}

							<Tabs.Content value='seo'>
								<ProductSeo
									doc={d}
									onSaved={() => doc.refetch()}
								/>
							</Tabs.Content>
						</Tabs.Root>
					</>
				)}
			</Flex>
		</Layout>
	);
};

export default ProductDetail;
