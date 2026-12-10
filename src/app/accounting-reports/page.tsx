'use client';

import { FC, Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, Flex, Grid, Input, Skeleton, Text } from '@chakra-ui/react';
import { Boxes, ChevronRight, FileText, Landmark, Percent, Search, ShoppingBag, ShoppingCart, Users, Wallet } from 'lucide-react';
import { Layout } from '@/components/library';
import { ErrorState } from '@/components/library/cl';
import { ReportRunner } from '@/components/library/accounting/ReportRunner';
import { AccReportMeta, useGetAccountingReportListQuery } from '@/components/library/store/services/accountingApi';

/**
 * Mint Accounting's Reports (backend docs/accounting AC-16; DiziCashier's /reportdashboard), as one workspace:
 * 1. the report categories (Customer/Supplier, Sales, Purchase, Financial, Expense, Stock, Tax) as cards;
 * 2. a category opens its reports in a list at the left;
 * 3. a report opens its filters at the right, with Generate / Print / Excel and the result below (ReportRunner).
 * The address keeps the choice (?group=…&report=…, then the filters and run=1 after Generate), so a copied link
 * opens the same place. "Search Report By Name" lists matching reports from every category.
 */

const iconOf = (group: string) => {
	const g = group.toLowerCase();
	if (/customer|supplier|trader/.test(g)) return Users;
	if (/sale/.test(g)) return ShoppingCart;
	if (/purchase/.test(g)) return ShoppingBag;
	if (/financ|account|bank|cash/.test(g)) return Landmark;
	if (/expense/.test(g)) return Wallet;
	if (/stock|inventory|product/.test(g)) return Boxes;
	if (/tax|vat/.test(g)) return Percent;
	return FileText;
};

const KEEP = ['group', 'report'];

const ReportsHub: FC = () => {
	const { data, isLoading, isError, error, refetch } = useGetAccountingReportListQuery();
	const params = useSearchParams();
	const router = useRouter();
	const [search, setSearch] = useState('');

	const groups = useMemo(() => {
		const by = new Map<string, AccReportMeta[]>();
		for (const r of data?.reports || []) by.set(r.group, [...(by.get(r.group) || []), r]);
		return [...by.entries()];
	}, [data]);

	const group = params.get('group') || '';
	const reportKey = params.get('report') || '';
	const q = search.trim().toLowerCase();
	const listed: AccReportMeta[] = q
		? (data?.reports || []).filter(r => r.title.toLowerCase().includes(q))
		: groups.find(([g]) => g === group)?.[1] || [];
	const report = (data?.reports || []).find(r => r.key === reportKey);

	const go = (next: { group?: string; report?: string }) => {
		const p = new URLSearchParams();
		if (next.group) p.set('group', next.group);
		if (next.report) p.set('report', next.report);
		router.replace(`/reports${p.size ? `?${p}` : ''}`, { scroll: false });
	};

	return (
		<Layout
			title={report?.title || group || 'Reports'}
			path='reports'>
			<Flex
				direction='column'
				gap={5}
				pb={10}>
				<Flex
					align='center'
					justify='space-between'
					gap={4}
					flexWrap='wrap'
					pb={4}
					borderBottomWidth='1px'
					borderColor='border.muted'>
					<Text
						as='h1'
						fontSize='xl'
						fontWeight='600'>
						Reports
					</Text>
					<Box
						position='relative'
						w={{ base: '100%', md: '300px' }}>
						<Box
							position='absolute'
							left={3}
							top='50%'
							transform='translateY(-50%)'
							color='fg.muted'
							pointerEvents='none'>
							<Search size={15} />
						</Box>
						<Input
							size='sm'
							ps={9}
							placeholder='Search Report By Name'
							value={search}
							onChange={e => setSearch(e.target.value)}
						/>
					</Box>
				</Flex>

				{isError ? (
					<ErrorState
						message={(error as any)?.data?.message || 'Couldn’t load the reports'}
						onRetry={refetch}
					/>
				) : isLoading ? (
					<Grid
						templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
						gap={3}>
						{[0, 1, 2, 3, 4, 5, 6].map(i => (
							<Skeleton
								key={i}
								h='84px'
								borderRadius='md'
							/>
						))}
					</Grid>
				) : (
					<>
						{/* 1. Categories */}
						<Grid
							templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)', xl: `repeat(${Math.min(groups.length, 7)}, 1fr)` }}
							gap={3}>
							{groups.map(([g, list]) => {
								const Icon = iconOf(g);
								const on = !q && g === group;
								return (
									<Box
										key={g}
										as='button'
										textAlign='left'
										px={4}
										py={3}
										borderWidth='1px'
										borderRadius='md'
										borderColor={on ? 'accent.solid' : 'border.muted'}
										bg={on ? 'accent.subtle' : 'bg.panel'}
										cursor='pointer'
										transition='border-color 0.15s, background 0.15s'
										_hover={{ borderColor: on ? 'accent.solid' : 'border.emphasized' }}
										aria-pressed={on}
										onClick={() => {
											setSearch('');
											go(on ? {} : { group: g });
										}}>
										<Flex
											align='center'
											gap={2}
											color={on ? 'accent.fg' : 'fg.muted'}>
											<Icon size={16} />
										</Flex>
										<Text
											mt={2}
											fontSize='sm'
											fontWeight='600'
											lineClamp={1}>
											{g}
										</Text>
										<Text
											fontSize='xs'
											color='fg.muted'>
											{list.length} {list.length === 1 ? 'report' : 'reports'}
										</Text>
									</Box>
								);
							})}
						</Grid>

						{/* 2. The category's reports  ·  3. the chosen report */}
						{!q && !group ? (
							<Text
								py={6}
								textAlign='center'
								color='fg.muted'
								fontSize='sm'>
								Choose a category to see its reports.
							</Text>
						) : (
							<Grid
								templateColumns={{ base: '1fr', lg: '260px minmax(0, 1fr)' }}
								gap={5}
								alignItems='start'>
								<Box
									borderWidth='1px'
									borderColor='border.muted'
									borderRadius='md'
									overflow='hidden'
									position={{ lg: 'sticky' }}
									top={{ lg: 4 }}>
									<Text
										px={4}
										py={2.5}
										fontWeight='600'
										fontSize='sm'
										bg='accent.solid'
										color='accent.contrast'>
										{q ? 'Matching Reports' : group}
									</Text>
									{!listed.length ? (
										<Text
											px={4}
											py={4}
											fontSize='sm'
											color='fg.muted'>
											No report matches “{search}”.
										</Text>
									) : (
										<Flex
											direction='column'
											py={1}>
											{listed.map(r => {
												const on = r.key === reportKey;
												return (
													<Flex
														key={r.key}
														as='button'
														align='center'
														justify='space-between'
														gap={2}
														textAlign='left'
														px={4}
														py={2}
														fontSize='sm'
														cursor='pointer'
														borderLeftWidth='3px'
														borderLeftColor={on ? 'accent.solid' : 'transparent'}
														bg={on ? 'accent.subtle' : 'transparent'}
														color={on ? 'accent.fg' : 'fg'}
														fontWeight={on ? '600' : '400'}
														_hover={{ bg: on ? 'accent.subtle' : 'bg.muted' }}
														aria-current={on ? 'true' : undefined}
														onClick={() => go({ group: r.group, report: r.key })}>
														<Box minW={0}>
															<Text lineClamp={2}>{r.title}</Text>
															{q && (
																<Text
																	fontSize='xs'
																	color='fg.muted'>
																	{r.group}
																</Text>
															)}
														</Box>
														<ChevronRight
															size={14}
															style={{ flexShrink: 0, opacity: on ? 1 : 0.4 }}
														/>
													</Flex>
												);
											})}
										</Flex>
									)}
								</Box>

								<Box
									minW={0}
									borderWidth='1px'
									borderColor='border.muted'
									borderRadius='md'
									p={{ base: 4, md: 5 }}>
									{report ? (
										<ReportRunner
											key={report.key}
											reportKey={report.key}
											keep={KEEP}
											heading
											onCancel={() => go({ group: report.group })}
										/>
									) : (
										<Text
											py={10}
											textAlign='center'
											color='fg.muted'
											fontSize='sm'>
											Pick a report to set its filters and generate it.
										</Text>
									)}
								</Box>
							</Grid>
						)}
					</>
				)}
			</Flex>
		</Layout>
	);
};

const ReportsPage: FC = () => (
	<Suspense>
		<ReportsHub />
	</Suspense>
);

export default ReportsPage;
