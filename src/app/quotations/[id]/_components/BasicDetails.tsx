import React, { ReactNode } from 'react';
import { Column, DetailItem } from '@/components/library';
import { Grid } from '@chakra-ui/react';

const BasicDetails = ({ data }: { data: any }) => {
	return (
		<Grid
			gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }}
			gap={2}>
			<Section>
				<Item title='Quotation:'>#{data?.invoice}</Item>
				<Item title='Quotation Time:'>
					{data?.createdAt ? new Date(data?.createdAt).toLocaleTimeString() : ''}
				</Item>
				<Item title='Quotation Date:'>
					{data?.quotationDate
						? new Date(data?.quotationDate).toLocaleDateString()
						: ''}
				</Item>
				<Item title='Address:'>{data?.address || '--'}</Item>
				<Item title='Outlet:'>{data?.outlet?.name || '--'}</Item>
				<Item title='Note:'>{data?.note || '--'}</Item>
			</Section>
			<Section>
				<Item title='Customer:'>
					{data?.customer?.name || 'Walk-in Customer'}
				</Item>
				<Item title='Email:'>{data?.customer?.email || '--'}</Item>
				<Item title='Phone:'>{data?.phone || data?.customer?.phone || '--'}</Item>
				{data?.customer?.addresses?.map((add: any, i: number) => (
					<Item
						key={i}
						title={`Address ${i + 1}:`}>
						{add.description}
					</Item>
				))}
			</Section>
		</Grid>
	);
};

const Item = ({ children, title }: { children: ReactNode; title: string }) => (
	<DetailItem
		row
		title={title}>
		{children}
	</DetailItem>
);

const Section = ({ children }: { children: ReactNode }) => (
	<Column
		gap={1.5}
		fontSize='.95rem'>
		{children}
	</Column>
);

export default BasicDetails;
