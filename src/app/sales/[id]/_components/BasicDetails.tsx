import React, { ReactNode } from 'react';
import { Column, DetailItem } from '@/components/library';
import { Grid, Text } from '@chakra-ui/react';

const BasicDetails = ({ data }: { data: any }) => {
	const convertAddress = (address: any) => {
		if (!address) return 'Walk-in Customer';
		const add = address?.address ? `${address?.address}, ` : '';
		const street = address?.street ? `${address?.street}, ` : '';
		const city = address?.city ? `${address?.city}, ` : '';
		const postalCode = address?.postalCode ? `${address?.postalCode}, ` : '';
		const country = address?.country ? `${address?.country}` : '';
		return `${add}${street}${city}${postalCode}${country}`;
	};
	return (
		<Grid gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={2}>
			<Section>
				<Item title='Invoice:'>#{data?.invoice}</Item>
				<Item title='Order Time:'>
					{data?.createdAt
						? new Date(data?.createdAt).toLocaleTimeString()
						: ''}
				</Item>
				<Item title='Order Date:'>
					{data?.createdAt
						? new Date(data?.createdAt).toLocaleDateString()
						: ''}
				</Item>
				<Item title='Recipient Address:'>{data?.address}</Item>
				<Item title='Payment Status:'>{data?.isPaid ? 'Paid' : 'Due'}</Item>
				<Item title='Order Note:'>{data?.note || '--'}</Item>
			</Section>
			<Section>
				<Item title='Customer:'>
					{data?.customerName || data?.customer?.name || 'Walk-in Customer'}
					{data?.isGuestOrder && (
						<Text as='span' fontSize='.8rem' color='gray.500' ml={2}>
							(guest)
						</Text>
					)}
				</Item>
				<Item title='Email:'>{data?.email || data?.customer?.email || '--'}</Item>
				{/* Guest orders have no Customer record, so the phone lives on the order
				    itself. Reading only customer.phone left it blank for every guest -
				    and it is the number the courier actually calls. */}
				<Item title='Phone:'>
					<Text as='span' fontWeight='700' fontSize='1rem'>
						{data?.phone || data?.shippingAddress?.phone || data?.customer?.phone || '--'}
					</Text>
				</Item>
				{data?.customer?.addresses?.map((add: any, i: number) => (
					<Item key={i} title={`Address ${i + 1}:`}>{add.description}</Item>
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
