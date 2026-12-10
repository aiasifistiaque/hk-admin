'use client';

import { FC, useEffect, useState } from 'react';
import NextLink from 'next/link';
import { Box, Button, Checkbox, Flex, Grid, Skeleton, Text } from '@chakra-ui/react';
import { Layout } from '@/components/library';
import { Panel } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import {
	ACC_CARDS,
	ACC_CARD_LABELS,
	ACC_CHARTS,
	ACC_CHART_LABELS,
	AccCard,
	AccChart,
	useGetAccountingDashboardPrefsQuery,
	useSaveAccountingDashboardPrefsMutation,
} from '@/components/library/store/services/accountingApi';

/**
 * Mint Accounting's Dashboard Settings (backend docs/accounting AC-06; DiziCashier's page of the same name): which of
 * the six cards and five charts this login's dashboard shows. Each login keeps its own choice; Apply saves it.
 */

type Pick<T extends string> = { all: readonly T[]; labels: Record<T, string>; value: T[]; onChange: (v: T[]) => void };

function Checks<T extends string>({ all, labels, value, onChange }: Pick<T>) {
	return (
		<Grid
			gridTemplateColumns={{ base: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }}
			gap={2}>
			{all.map(k => {
				const on = value.includes(k);
				return (
					<Checkbox.Root
						key={k}
						size='sm'
						checked={on}
						onCheckedChange={() => onChange(on ? value.filter(v => v !== k) : all.filter(x => x === k || value.includes(x)))}
						p={2.5}
						borderWidth='1px'
						borderColor={on ? 'border.emphasized' : 'border.muted'}
						borderRadius='md'
						cursor='pointer'>
						<Checkbox.HiddenInput />
						<Checkbox.Control />
						<Checkbox.Label fontSize='sm'>{labels[k]}</Checkbox.Label>
					</Checkbox.Root>
				);
			})}
		</Grid>
	);
}

const DashboardSettingsPage: FC = () => {
	const { data, isLoading } = useGetAccountingDashboardPrefsQuery();
	const [save, { isLoading: saving }] = useSaveAccountingDashboardPrefsMutation();
	const [cards, setCards] = useState<AccCard[]>([]);
	const [charts, setCharts] = useState<AccChart[]>([]);
	useEffect(() => {
		if (!data) return;
		setCards(data.cards);
		setCharts(data.charts);
	}, [data]);
	const changed = !!data && (cards.join() !== data.cards.join() || charts.join() !== data.charts.join());

	const apply = async () => {
		try {
			await save({ cards, charts }).unwrap();
			toaster.create({ type: 'success', title: 'Dashboard updated' });
		} catch (e: any) {
			toaster.create({ type: 'error', title: e?.data?.message || 'Couldn’t save your choice' });
		}
	};

	return (
		<Layout
			title='Dashboard Settings'
			path='dashboard-settings'>
			<Flex
				direction='column'
				gap={4}
				maxW='880px'
				pt={2}
				pb={8}>
				<Text
					fontSize='sm'
					color='fg.muted'>
					Choose what your dashboard shows. This is your own choice; other logins keep theirs.
				</Text>
				{isLoading ? (
					<Skeleton
						h='240px'
						borderRadius='lg'
					/>
				) : (
					<>
						<Panel
							title='Cards'
							subtitle='The figures across the top'>
							<Checks
								all={ACC_CARDS}
								labels={ACC_CARD_LABELS}
								value={cards}
								onChange={setCards}
							/>
						</Panel>
						<Panel
							title='Charts'
							subtitle='The charts below the cards'>
							<Checks
								all={ACC_CHARTS}
								labels={ACC_CHART_LABELS}
								value={charts}
								onChange={setCharts}
							/>
						</Panel>
						<Flex
							gap={2}
							justify='flex-end'>
							<Box flex='1' />
							<Button
								asChild
								size='sm'
								variant='outline'>
								<NextLink href='/'>Back to the dashboard</NextLink>
							</Button>
							<Button
								size='sm'
								onClick={apply}
								loading={saving}
								disabled={!changed}>
								Apply
							</Button>
						</Flex>
					</>
				)}
			</Flex>
		</Layout>
	);
};

export default DashboardSettingsPage;
