import { InputProps } from '@chakra-ui/react';

export type VDataMenuProps = Omit<InputProps, 'type' | 'value' | 'item' | 'form'> & {
	label: string;
	isRequired?: boolean;
	placeholder?: string;
	value: any;
	helper?: string;
	model: string;
	dataModel?: any;
	hideNew?: boolean;
	form: boolean;
	item?: any;
	field?: string;
	type?: 'object' | 'value' | string;
	dataKey?: 'string';
	unselect?: boolean;
	menuKey?: string;
	subMenuChildren?: string;
	subMenuKey?: string;
	menuAddOnKey?: string;
	addItem?: boolean;
	valueKey?: string;
	uniqueBy?: string;
};
