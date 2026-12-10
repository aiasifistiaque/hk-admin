'use client';

import { FC, ReactNode, useMemo } from 'react';
import NextLink from 'next/link';
import { Box, Button, Flex, IconButton, Skeleton, Table, Text } from '@chakra-ui/react';
import { FileText, Pencil, Plus } from 'lucide-react';
import { Layout } from '@/components/library';
import { ErrorState } from '@/components/library/cl';
import { useGetAllQuery } from '@/components/library/store';
import { createPath, editPath } from '@/components/library/config/lib/constants/panel';

/**
 * Mint Accounting's Payment Methods (backend docs/accounting AC-12; DiziCashier's /paymentmethods): two tables on one
 * page. On top the payment methods a sale can be paid with, each auto-deposited to an account — Name, Payment Type,
 * Account, Charge, Action. Under it the Mobile Bank accounts that are not auto-deposited — Name, Current Balance,
 * Cash Out Balance, Action. Each has its own "+Add". DiziCashier's layout, Mint's look (accent header bars).
 */

const TYPE_LABEL: Record<string, string> = { cash: 'Cash', bank: 'Bank', mobile: 'Mobile Banking' };

const amount = (n: any) => (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const idOf = (v: any): string => (v && typeof v === 'object' ? String(v._id || '') : String(v || ''));

const Section: FC<{ title: string; add: string; addTop?: boolean; children: ReactNode; footer?: ReactNode }> = ({
	title,
	add,
	addTop,
	children,
	footer,
}) => {
	const addButton = (
		<Button
			asChild
			size='xs'
			h='28px'
			px={3}
			fontSize='12px'>
			<NextLink href={add}>
				<Plus size={13} /> Add
			</NextLink>
		</Button>
	);
	return (
		<Flex
			direction='column'
			gap={4}>
			<Flex
				align='center'
				justify='space-between'
				gap={4}
				pb={3}
				borderBottomWidth='1px'
				borderColor='border.muted'>
				<Text
					as='h2'
					fontSize='md'
					fontWeight='600'>
					{title}
				</Text>
				{addTop && addButton}
			</Flex>
			{children}
			{footer}
			{!addTop && <Box>{addButton}</Box>}
		</Flex>
	);
};

const HEAD_CSS = { '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', py: 2, h: '36px', borderBottomWidth: 0 } };
const ROW_CSS = { '&:nth-of-type(even)': { bg: 'bg.subtle' } };

const Empty: FC<{ cols: number; text: string }> = ({ cols, text }) => (
	<Table.Row>
		<Table.Cell
			colSpan={cols}
			textAlign='center'
			color='fg.muted'
			py={6}>
			{text}
		</Table.Cell>
	</Table.Row>
);

const EditButton: FC<{ href: string; name: string }> = ({ href, name }) => (
	<IconButton
		asChild
		size='xs'
		variant='ghost'
		aria-label={`Edit ${name}`}
		title='Edit'>
		<NextLink href={href}>
			<Pencil />
		</NextLink>
	</IconButton>
);

const PaymentMethodListPage: FC = () => {
	const methods = useGetAllQuery({ path: 'payment-methods', limit: 1000, sort: 'name' });
	const accounts = useGetAllQuery({ path: 'accounts', limit: 1000, sort: 'name' });
	const { data: settings } = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const currency = settings?.doc?.[0]?.currency || '৳';

	const accountName = useMemo(() => {
		const out = new Map<string, string>();
		for (const a of accounts.data?.doc || []) out.set(String(a._id), a.name);
		return out;
	}, [accounts.data]);

	const methodRows: any[] = methods.data?.doc || [];
	const mobileBanks: any[] = useMemo(() => (accounts.data?.doc || []).filter((a: any) => a.group === 'mobile_bank'), [accounts.data]);

	const isError = methods.isError || accounts.isError;
	const isLoading = methods.isLoading || accounts.isLoading;

	return (
		<Layout
			title='Payment Methods'
			path='payment-methods'>
			<Flex
				direction='column'
				gap={10}
				pb={10}>
				{isError ? (
					<ErrorState
						message='Couldn’t load the payment methods'
						onRetry={() => {
							methods.refetch();
							accounts.refetch();
						}}
					/>
				) : isLoading ? (
					<Flex
						direction='column'
						gap={8}>
						{[0, 1].map(i => (
							<Skeleton
								key={i}
								h='160px'
								borderRadius='md'
							/>
						))}
					</Flex>
				) : (
					<>
						<Section
							title='Card & Mobile Banking Payment Method List (Auto deposited to Bank)'
							add={createPath('payment-methods')}
							addTop
							footer={
								<Text
									fontSize='sm'
									color='fg.muted'>
									Total Items: {methodRows.length}
								</Text>
							}>
							<Table.Root
								size='sm'
								interactive>
								<Table.Header>
									<Table.Row
										bg='accent.solid'
										css={HEAD_CSS}>
										<Table.ColumnHeader w='28%'>Name</Table.ColumnHeader>
										<Table.ColumnHeader>Payment Type</Table.ColumnHeader>
										<Table.ColumnHeader>Account</Table.ColumnHeader>
										<Table.ColumnHeader>Charge</Table.ColumnHeader>
										<Table.ColumnHeader
											w='100px'
											textAlign='right'>
											Action
										</Table.ColumnHeader>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{methodRows.length === 0 && (
										<Empty
											cols={5}
											text='No payment methods yet.'
										/>
									)}
									{methodRows.map(m => (
										<Table.Row
											key={m._id}
											css={ROW_CSS}>
											<Table.Cell color={m.isActive === false ? 'fg.muted' : undefined}>
												{m.name}
												{m.isActive === false && (
													<Text
														as='span'
														ml={2}
														fontSize='xs'
														color='fg.muted'>
														(inactive)
													</Text>
												)}
											</Table.Cell>
											<Table.Cell>{TYPE_LABEL[m.paymentType] || m.paymentType || '—'}</Table.Cell>
											<Table.Cell>{m.depositTo?.name || accountName.get(idOf(m.depositTo)) || '—'}</Table.Cell>
											<Table.Cell fontVariantNumeric='tabular-nums'>{Number(m.charge) || 0}%</Table.Cell>
											<Table.Cell textAlign='right'>
												<EditButton
													href={editPath('payment-methods', m._id)}
													name={m.name}
												/>
											</Table.Cell>
										</Table.Row>
									))}
								</Table.Body>
							</Table.Root>
						</Section>

						<Section
							title='Mobile Bank List (Not auto deposit to Bank)'
							add={`${createPath('accounts')}?fill_type=asset&fill_group=mobile_bank`}>
							<Table.Root
								size='sm'
								interactive>
								<Table.Header>
									<Table.Row
										bg='accent.solid'
										css={HEAD_CSS}>
										<Table.ColumnHeader w='28%'>Name</Table.ColumnHeader>
										<Table.ColumnHeader>Current Balance ({currency})</Table.ColumnHeader>
										<Table.ColumnHeader>Cash Out Balance ({currency})</Table.ColumnHeader>
										<Table.ColumnHeader
											w='100px'
											textAlign='right'>
											Action
										</Table.ColumnHeader>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{mobileBanks.length === 0 && (
										<Empty
											cols={4}
											text='No mobile bank accounts yet.'
										/>
									)}
									{mobileBanks.map(a => (
										<Table.Row
											key={a._id}
											css={ROW_CSS}>
											<Table.Cell color={a.isActive === false ? 'fg.muted' : undefined}>{a.name}</Table.Cell>
											<Table.Cell fontVariantNumeric='tabular-nums'>{amount(a.balance)}</Table.Cell>
											<Table.Cell fontVariantNumeric='tabular-nums'>{amount(a.cashOutBalance)}</Table.Cell>
											<Table.Cell textAlign='right'>
												<Flex
													gap={1}
													justify='flex-end'>
													<IconButton
														asChild
														size='xs'
														variant='ghost'
														aria-label={`Statement of ${a.name}`}
														title='Account statement'>
														<NextLink href={`/accounts/statement?account=${a._id}`}>
															<FileText />
														</NextLink>
													</IconButton>
													{!a.systemKey && (
														<EditButton
															href={editPath('accounts', a._id)}
															name={a.name}
														/>
													)}
												</Flex>
											</Table.Cell>
										</Table.Row>
									))}
								</Table.Body>
							</Table.Root>
						</Section>
					</>
				)}
			</Flex>
		</Layout>
	);
};

export default PaymentMethodListPage;
