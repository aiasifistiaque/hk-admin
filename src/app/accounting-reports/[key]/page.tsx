'use client';

import { FC, Suspense } from 'react';
import NextLink from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Flex, Link, Text } from '@chakra-ui/react';
import { ChevronLeft } from 'lucide-react';
import { Layout } from '@/components/library';
import { ReportRunner } from '@/components/library/accounting/ReportRunner';
import { useGetAccountingReportListQuery } from '@/components/library/store/services/accountingApi';

/** One report on a page of its own (/reports/<key>, AC-16): a back link, the title, then the shared ReportRunner. */
const ReportPage: FC = () => {
	const { key } = useParams<{ key: string }>();
	const router = useRouter();
	const { data } = useGetAccountingReportListQuery();
	const title = data?.reports.find(r => r.key === key)?.title || 'Report';
	return (
		<Layout
			title={title}
			path='reports'>
			<Flex
				direction='column'
				gap={5}
				pb={10}>
				<Flex
					align='center'
					gap={3}
					pb={4}
					borderBottomWidth='1px'
					borderColor='border.muted'>
					<Link
						asChild
						color='fg.muted'
						aria-label='All Reports'>
						<NextLink href='/reports'>
							<ChevronLeft size={18} />
						</NextLink>
					</Link>
					<Text
						as='h1'
						fontSize='xl'
						fontWeight='600'>
						{title}
					</Text>
				</Flex>
				<ReportRunner
					reportKey={key}
					onCancel={() => router.push('/reports')}
				/>
			</Flex>
		</Layout>
	);
};

const AccountingReportPage: FC = () => (
	<Suspense>
		<ReportPage />
	</Suspense>
);

export default AccountingReportPage;
