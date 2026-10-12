'use client';

import { FC, useRef, useState, useEffect } from 'react';
import { Menu, Flex, Input, MenuDivider, MenuItem } from '@chakra-ui/react';
import { DataMenuButton, FormControl, MenuContainer, useGetAllQuery } from '../../..';
import { hiddenInputCss, WIDTH } from './styles';
import MenuSearchInput from './MenuSearchInput';
import MenuScrollList from './MenuScrollList';
import MenuModalTriggers from './MenuModalTriggers';

const getNestedValue = (obj: any, path: string) =>
	path.split('.').reduce((acc, part) => acc?.[part], obj);

const VDataMenu: FC<any> = ({
	label,
	item,
	isRequired,
	placeholder,
	value,
	helper,
	model,
	dataModel,
	form,
	hideNew = false,
	field,
	type = 'value',
	dataKey = '_id',
	menuKey = 'name',
	subMenuChildren,
	subMenuKey,
	menuAddOnKey,
	unselect = true,
	uniqueBy,
	inStockOnly = false,
	...props
}) => {
	const [title, setTitle] = useState<string>(placeholder || `Select ${label || model || 'option'}`);
	const [search, setSearch] = useState<string>('');
	const [autoSelectPending, setAutoSelectPending] = useState<boolean>(false);
	const searchInputRef = useRef<any>(null);
	const hiddenInputRef = useRef<any>(null);
	const btnRef = useRef<any>(null);
	const addItemRef = useRef<any>(null);

	const { data, isFetching } = useGetAllQuery(
		{
			path: model || '',
			limit: '999',
			sort: item?.sorting || 'variantName',
			search,
			...(item?.filter && {
				filters: { [item?.filter?.key]: form[item?.filter?.value] },
			}),
		},
		{ skip: item?.filter && !form[item?.filter?.value] }
	);

	const isFilteringInStock = inStockOnly || model?.includes('inStock=true');
	const rawItems: any[] = data?.doc || [];
	const filteredRawItems = isFilteringInStock
		? rawItems.filter((it: any) => (it?.quantity ?? 0) > 0)
		: rawItems;
	const items = uniqueBy
		? filteredRawItems.filter((it: any, idx: number, self: any[]) => {
				const val = getNestedValue(it, uniqueBy);
				if (!val) return true;
				return idx === self.findIndex((t: any) => getNestedValue(t, uniqueBy) === val);
		  })
		: filteredRawItems;

	const handleChange = (selectedItem: any) => {
		if (props.onChange) {
			props.onChange({
				target: {
					name: props.name,
					value: type === 'object' ? selectedItem : selectedItem?.[dataKey],
				},
			} as any);
		}
		setTitle(selectedItem?.name);
		setSearch('');
		setAutoSelectPending(false);
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			e.stopPropagation();
			if (items?.length > 0) {
				const chosen = items.find((it: any) => (it.quantity ?? 1) > 0) || items[0];
				handleChange(chosen);
			} else if (isFetching) {
				setAutoSelectPending(true);
			}
		}
	};

	useEffect(() => {
		if (autoSelectPending && !isFetching) {
			setAutoSelectPending(false);
			if (items?.length > 0) {
				const chosen = items.find((it: any) => (it.quantity ?? 1) > 0) || items[0];
				handleChange(chosen);
			}
		}
	}, [autoSelectPending, isFetching, items]);

	const getNameById = (id: string | undefined, key = 'name') =>
		data?.doc?.find((it: any) => it._id === id)?.[key] || id;

	const canAddItem = item?.addItem || item?.schema?.addItem;
	const targetModel = model || item?.model || item?.schema?.model;

	return (
		<Flex w='full'>
			<MenuModalTriggers
				dataModel={dataModel}
				model={model}
				item={item}
				btnRef={btnRef}
				addItemRef={addItemRef}
				onItemAdd={handleChange}
			/>
			<Menu initialFocusRef={searchInputRef} onClose={() => setSearch('')}>
				{({ isOpen }) => (
					<>
						<FormControl isRequired={isRequired} label={label} helper={helper} w='full'>
							<DataMenuButton value={value} isActive={isOpen}>
								{value ? getNameById(value, menuKey) : placeholder || title || `Select ${label || model || 'option'}`}
							</DataMenuButton>
							<Input ref={hiddenInputRef} isRequired={isRequired} value={value} {...hiddenInputCss} {...props} />
						</FormControl>

						<MenuContainer w={WIDTH}>
							<MenuSearchInput
								isOpen={isOpen}
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								onKeyDown={handleKeyDown}
								inputRef={searchInputRef}
							/>
							<MenuDivider mb={1} />
							{dataModel && (
								<>
									<MenuItem onClick={() => btnRef.current.click()}>Add new {targetModel}</MenuItem>
									<MenuDivider mt={1} mb={0} />
								</>
							)}
							{canAddItem && (
								<>
									<MenuItem fontWeight='700' onClick={() => addItemRef.current.click()}>(+) Add New Item</MenuItem>
									<MenuDivider mt={1} mb={0} />
								</>
							)}
							<MenuScrollList
								unselect={unselect}
								isFetching={isFetching}
								items={items}
								menuKey={menuKey}
								subMenuChildren={subMenuChildren}
								subMenuKey={subMenuKey}
								onSelect={handleChange}
							/>
						</MenuContainer>
					</>
				)}
			</Menu>
		</Flex>
	);
};

export default VDataMenu;
