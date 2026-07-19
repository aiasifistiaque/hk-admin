'use client';
import { useGetAllQuery, ShowSum, Count, applyFilters } from '@/components/library';
import React from 'react';
import { Grid } from '@chakra-ui/react';
import { useAppDispatch } from '@/hooks';

const OrderItems = () => {
	const dispatch = useAppDispatch();
	return (
		<Grid
			w='full'
			templateColumns={{ base: '1fr 1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr 1fr' }}
			gap={2}>
			<Count
				onClick={() =>
					dispatch(
						applyFilters({
							key: 'status_in',
							value: 'delivered',
						})
					)
				}
				title='Delivered'
				path='custom-order'
				filters={{ status: 'delivered' }}
			/>
			<Count
				title='Processing'
				path='custom-order'
				filters={{ status: 'processing' }}
				onClick={() =>
					dispatch(
						applyFilters({
							key: 'status_in',
							value: 'processing',
						})
					)
				}
			/>
			<Count
				title='Pending'
				path='custom-order'
				filters={{ status: 'pending' }}
				onClick={() =>
					dispatch(
						applyFilters({
							key: 'status_in',
							value: 'pending',
						})
					)
				}
			/>
			<Count
				title='Cancelled'
				path='custom-order'
				filters={{ status: 'cancel' }}
				onClick={() =>
					dispatch(
						applyFilters({
							key: 'status_in',
							value: 'cancel',
						})
					)
				}
			/>
		</Grid>
	);
};

export default OrderItems;
