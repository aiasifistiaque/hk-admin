'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { Button, Flex, Text } from '@chakra-ui/react';
import moment from 'moment';
import {
	Column,
	Layout,
	VInput,
	useGetAllQuery,
	useGetByIdQuery,
	useGetQuery,
} from '@/components/library';
import ReportTable from '@/components/library/components/chart/ReportTable';

const CustomerTransactionsPage = () => {
	const { id }: { id: string } = useParams();
	const [from, setFrom] = React.useState('');
	const [to, setTo] = React.useState(moment().format('YYYY-MM-DD'));
	const [filters, setFilters] = React.useState<any>({});

	const { data: customer } = useGetByIdQuery(
		{
			path: 'customers',
			id,
		},
		{ skip: !id },
	);

	const { data: getAccount, isFetching: isAccountFetching } = useGetQuery({
		path: `accounts/g/slug/accounts-receivable`,
	});

	React.useEffect(() => {
		if (!customer) return;

		const startingDate = customer?.openingBalanceDate || customer?.createdAt;
		if (startingDate && !from) {
			setFrom(moment(startingDate).format('YYYY-MM-DD'));
		}
	}, [customer, from]);

	const handleGenerateReport = () => {
		console.log(
			'condition',
			id || from || to || isAccountFetching || getAccount?.id,
		);
		if (!id || !from || !to || isAccountFetching || !getAccount?.id) return;

		setFilters({
			account: getAccount.id,
			customer: id,
			date_btwn: `${from}_${to}`,
		});
	};
	console.log('Generating report with filters:', filters);
	const { data, isFetching } = useGetAllQuery(
		{
			path: 'reports',
			sort: 'date',
			limit: 9999,
			filters,
		},
		{
			skip:
				isAccountFetching ||
				!id ||
				!from ||
				!to ||
				!getAccount?.id ||
				Object.keys(filters).length === 0,
		},
	);

	const customerLabel = customer?.code || customer?.name || id;

	return (
		<Layout
			title={customerLabel ? `Transactions (${customerLabel})` : 'Transactions'}
		>
			<Column my={4} gap={4}>
				<Flex gap={4} alignItems='flex-end' flexWrap='wrap'>
					<VInput
						type='date'
						label='Starting Date'
						value={from}
						onChange={(e: any) => setFrom(e.target.value)}
					/>
					<VInput
						type='date'
						label='End Date'
						value={to}
						onChange={(e: any) => setTo(e.target.value)}
					/>
					<Button
						onClick={handleGenerateReport}
						isDisabled={!id || !from || !to || isAccountFetching}
						size='sm'
						w='200px'
						isLoading={isFetching || isAccountFetching}
						mt={6}
					>
						Generate
					</Button>
				</Flex>

				{data?.doc?.length ? (
					<ReportTable filter={`customer=${id}`} data={data} />
				) : (
					<Text color='gray.500'>
						No transactions found for the selected range.
					</Text>
				)}
			</Column>
		</Layout>
	);
};

export default CustomerTransactionsPage;
