'use client';

import { Button } from '@chakra-ui/react';
import { FilterSectionContainer } from './filter-components';
import { useAppDispatch, useAppSelector } from '../hooks';
import { clearFilters, useGetFiltersQuery } from '../store';
import { hasActiveFilters } from '../functions';
import DynamicFilterItem, { FilterItemType } from './DynamicFilterItem';
import StockStatusFilter from './filters/StockStatusFilter';

const DynamicFilters = ({ path }: { path: any }) => {
	const dispatch = useAppDispatch();
	const { data, isFetching, isError } = useGetFiltersQuery(path);
	const { filters } = useAppSelector(state => state.table);
	const handleClearFilter = () => dispatch(clearFilters());

	if (isFetching || isError) return null;

	const isStockPage = typeof path === 'string' && path.includes('stocks');

	return (
		<FilterSectionContainer>
			{data?.map((item: FilterItemType, i: number) => (
				<DynamicFilterItem key={i} item={item} />
			))}

			{isStockPage && <StockStatusFilter />}

			{hasActiveFilters(filters) && (
				<Button
					_dark={{ color: 'text.dark' }}
					onClick={handleClearFilter}
					variant='link'
					fontWeight='600'
					ml={2}
					size='sm'
				>
					Clear filters
				</Button>
			)}
		</FilterSectionContainer>
	);
};

export default DynamicFilters;
