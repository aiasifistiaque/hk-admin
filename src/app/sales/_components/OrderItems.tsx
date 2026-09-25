'use client';
import { useGetAllQuery, ShowSum, Count, applyFilters, Sum } from '@/components/library';
import React from 'react';
import { Grid } from '@chakra-ui/react';
import { useAppDispatch, useAppSelector } from '@/hooks';

const OrderItems = () => {
	const dispatch = useAppDispatch();
	const { filters } = useAppSelector((state: any) => state.table);
	
	return (
		<Grid
			w='full'
			templateColumns={{ base: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(6, 1fr)' }}
			gap={2}>
			<Sum
				title='Total Sale'
				path='sales'
				field='total'
				price={true}
				filters={{ ...filters }}
			/>
			<Sum
				title='Total Due'
				path='sales'
				field='dueAmount'
				price={true}
				filters={{ ...filters }}
			/>
			<Count
				onClick={() =>
					dispatch(
						applyFilters({
							key: 'status_in',
							value: 'completed',
						})
					)
				}
				title='Completed'
				path='sales'
				filters={{ ...filters, status: 'completed' }}
			/>
			<Count
				title='Confirmed'
				path='sales'
				filters={{ ...filters, status: 'confirmed' }}
				onClick={() =>
					dispatch(
						applyFilters({
							key: 'status_in',
							value: 'confirmed',
						})
					)
				}
			/>
			<Count
				title='Pending'
				path='sales'
				filters={{ ...filters, status: 'pending' }}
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
				path='sales'
				filters={{ ...filters, status: 'cancelled' }}
				onClick={() =>
					dispatch(
						applyFilters({
							key: 'status_in',
							value: 'cancelled',
						})
					)
				}
			/>
		</Grid>
	);
};

export default OrderItems;
