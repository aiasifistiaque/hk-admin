'use client';
import React, { useState } from 'react';
import {
	Layout,
	useGetByIdQuery,
	OrderItems,
	Column,
	Section,
	OrderListGrid,
	convertToFormFields,
	CreateModal,
} from '@/components/library';
import { useParams } from 'next/navigation';
import { Button, ButtonGroup, Flex } from '@chakra-ui/react';
import { useSelector } from 'react-redux';
import {
	LeftSection,
	BasicDetails,
	OrderPayments,
	OrderDelivery,
	updateAddressModel,
} from './_components';

const customOrderStatus = [
	{ label: 'Pending', value: 'pending' },
	{ label: 'Processing', value: 'processing' },
	{ label: 'Ready to Ship', value: 'ready-to-ship' },
	{ label: 'Shipped', value: 'shipped' },
	{ label: 'Delivered', value: 'delivered' },
	{ label: 'Cancel', value: 'cancel' },
];

const updateForm = convertToFormFields({
	schema: {
		status: {
			label: 'Order Status',
			type: 'select',
			options: customOrderStatus,
		},
	},
	layout: [
		{
			sectionTitle: 'Update Order Status',
			fields: ['status'],
		},
	],
	type: 'update',
});

const URL = process.env.NEXT_PUBLIC_BACKEND || 'http://localhost:5000';

const OrderDetailPage = () => {
	const { id }: { id: string } = useParams();

	const [isDownloading, setIsDownloading] = useState(false);
	const token = useSelector((state: any) => state.auth?.token);

	const { data, isFetching, isLoading } = useGetByIdQuery(
		{
			path: 'custom-order',
			id: id,
		},
		{
			skip: !id,
		}
	);


	const handleExport = async () => {
		if (!data?._id) return;

		setIsDownloading(true);
		try {
			const res = await fetch(`${URL}/custom-order/export/invoice/dl`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					authorization: token || '',
				},
				body: JSON.stringify({ id: data._id }),
			});

			if (!res.ok) throw new Error('Failed to download invoice');

			const blob = await res.blob();
			const blobUrl = window.URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.href = blobUrl;
			link.download = `Invoice_${data?.invoice || data._id}.pdf`;
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.URL.revokeObjectURL(blobUrl);
		} catch (error) {
			console.error('Download invoice error:', error);
		} finally {
			setIsDownloading(false);
		}
	};

	if (!data || isLoading)
		return (
			<Layout
				title='Loading...'
				path='custom-order'>
				...
			</Layout>
		);

	return (
		<Layout
			title={`Invoice #${data?.invoice}`}
				path='custom-order'>
			<Column
				gap={{ base: 4, md: 6 }}
				pt={{ base: 2, md: 0 }}>
				<Section
					heading='Order DETAILS'
					rightComponent={
						<CreateModal
							path='custom-order'
							id={id}
							type='update'
							data={updateAddressModel}>
							<Button size='sm'>Update Address</Button>
						</CreateModal>
					}>
					<BasicDetails data={data} />
					<Flex>
						<Button
							size='xs'
							onClick={handleExport}
							loadingText='Preparing...'
							isLoading={isDownloading}>
							Download Invoice
						</Button>
					</Flex>
				</Section>
				<Section
					mb={2}
					heading='Order Details'
					rightComponent={
						<CreateModal
							path='custom-order'
							id={id}
							type='update'
							data={updateForm}>
							<Button size='sm'>Update Order Status</Button>
						</CreateModal>
					}>
					<OrderListGrid>
						<Flex flexDirection='column'>
							<OrderItems data={data} />
						</Flex>
						<Column
							flex={1}
							gap={4}>
							<Column
								gap={2}
								flex={1}>
								<LeftSection data={data} />
							</Column>
						</Column>
					</OrderListGrid>
				</Section>

				<OrderPayments
					order={id}
					invoice={data?.invoice}
					dueAmount={data?.dueAmount}
					account={data?.account}
				/>
			</Column>
		</Layout>
	);
};

export default OrderDetailPage;
