'use client';

import { FC } from 'react';
import {
	BooleanFilter,
	DateFilter,
	MultiSelectFilter,
	RangeFilter,
	TextFilter,
	SelectFilter,
} from './filters';

export type FilterItemType = {
	name?: any;
	field: any;
	label: any;
	title: any;
	type: 'boolean' | 'multi-select' | 'date' | 'range' | 'text' | 'select';
	options?: any;
};

const DynamicFilterItem: FC<{ item: FilterItemType }> = ({ item }) => {
	const commonProps = {
		field: item?.field || item?.name,
		label: item?.label,
		title: item?.title,
	};
	if (!commonProps.field) return null;

	switch (item.type) {
		case 'boolean':
			return <BooleanFilter {...commonProps} />;
		case 'multi-select':
			return <MultiSelectFilter {...commonProps} options={item?.options} />;
		case 'date':
			return <DateFilter {...commonProps} />;
		case 'text':
			return <TextFilter {...commonProps} />;
		case 'range':
			return <RangeFilter {...commonProps} />;
		case 'select':
			return <SelectFilter {...commonProps} options={item?.options} />;
		default:
			return null;
	}
};

export default DynamicFilterItem;
