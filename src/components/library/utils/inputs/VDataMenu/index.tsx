'use client';

import {
	Menu,
	MenuGroup,
	Flex,
	Input,
	useDisclosure,
	MenuDivider,
	Button,
} from '@chakra-ui/react';

import { useState, FC, useRef, useEffect } from 'react';

import {
	DataMenuButton,
	CreateModal,
	MenuContainer,
	MenuItem,
	ItemOfDataMenu,
	useGetAllQuery,
	FormControl,
	Scroll,
	CreateServerModal,
	JsonView,
	JSONDisplay,
} from '../../..';

import { VDataMenuProps } from './types';
import {
	hiddenInputCss,
	searchInputCss,
	unselectTextCss,
	MAX_H,
	WIDTH,
} from './styles';

const getNestedValue = (obj: any, path: string) => {
	return path.split('.').reduce((acc, part) => acc?.[part], obj);
};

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
	...props
}) => {
	const { onOpen, onClose, isOpen } = useDisclosure();

	const closeMenu = () => {
		setSearch('');
		onClose();
	};

	const [title, setTitle] = useState<string>(placeholder || `Select ${label || model || 'option'}`);
	const [search, setSearch] = useState<string>('');

	const { data, isFetching, isError, error, isSuccess } = useGetAllQuery(
		{
			path: model || '',
			limit: '999',
			sort: item?.sorting || 'name',
			search,
			...(item?.filter && {
				filters: {
					[item?.filter?.key]: form[item?.filter?.value],
				},
			}),
		},
		{
			skip: item?.filter && !form[item?.filter?.value],
		},
	);

	const handleSearch = (e: any) => {
		setSearch(e.target.value);
	};

	const handleChange = (e: any) => {
		if (props.onChange) {
			const event = {
				target: {
					name: props.name,
					value: type == 'object' ? e : e?.[dataKey],
				},
			} as any;
			props.onChange(event);
		}
		setTitle(e?.name);
		onClose();
	};

	// useEffect(() => {
	// 	if (!item?.filter) return;
	// 	handleChange({ name: ``, _id: undefined });
	// }, [item?.filter, form[item?.filter?.value]]);

	const getNameById = (id: string | undefined, key = 'name') => {
		const item = data?.doc?.find((item: any) => item._id === id);
		return item?.[key] || id;
	};

	const inputRef = useRef<any>(null);
	const btnRef = useRef<any>(null);
	const addItemRef = useRef<any>(null);

	useEffect(() => {
		if (isOpen) {
			if (inputRef.current) inputRef.current.focus();
		}
	}, [isOpen, onOpen, onClose]);

	const rawItems: any[] = data?.doc || [];
	const items = uniqueBy
		? rawItems.filter((item: any, index: number, self: any[]) => {
				const val = getNestedValue(item, uniqueBy);
				if (!val) return true;
				return index === self.findIndex((t: any) => getNestedValue(t, uniqueBy) === val);
		  })
		: rawItems;

	const renderMenuItems = items.map((item: any, i: number) => (
		<ItemOfDataMenu
			cursor='pointer'
			id={item?._id}
			key={i}
			onClick={() => handleChange(item)}
		>
			{getNestedValue(item, menuKey)}{' '}
			{subMenuChildren &&
				subMenuKey &&
				`${subMenuChildren} ${getNestedValue(item, subMenuKey)}`}
			{/* {menuAddOnKey && `(${getNestedValue(item, menuAddOnKey)})`} */}
		</ItemOfDataMenu>
	));
	// console.log('rendered menu items', data?.doc);

	const canAddItem = item?.addItem || item?.schema?.addItem;
	const targetModel = model || item?.model || item?.schema?.model;

	return (
		<Flex w='full'>
			{/* <JsonView data={item} /> */}
			{dataModel && (
				<CreateModal
					data={dataModel}
					path={model}
					trigger={
						<Button display='none' ref={btnRef}>
							Add new {targetModel}
						</Button>
					}
					type='post'
					onSuccess={(item: any) => handleChange(item)}
				/>
			)}
			{canAddItem && (
				<CreateServerModal
					onNewItemAdd={(item: any) => handleChange(item)}
					path={targetModel}
					trigger={
						<Button display='none' ref={addItemRef}>
							Add New Item
						</Button>
					}
				/>
			)}
			<Menu onClose={closeMenu}>
				{({ isOpen }) => (
					<>
						<FormControl
							isRequired={isRequired}
							label={label}
							helper={helper}
							w='full'
						>
							<DataMenuButton value={value} isActive={isOpen}>
								{value ? getNameById(value, menuKey) : placeholder || title || `Select ${label || model || 'option'}`}
							</DataMenuButton>
							<Input
								ref={inputRef}
								isRequired={isRequired}
								value={value}
								{...hiddenInputCss}
								{...props}
							/>
						</FormControl>

						<MenuContainer w={WIDTH}>
							<MenuGroup>
								<Flex p={1} py={0.5}>
									<Input
										{...searchInputCss}
										value={search}
										onChange={handleSearch}
									/>
								</Flex>
							</MenuGroup>
							<MenuDivider mb={1} />
							{dataModel && (
								<>
									<MenuItem onClick={() => btnRef.current.click()}>
										Add new {model}
									</MenuItem>
									<MenuDivider mt={1} mb={0} />
								</>
							)}
							{canAddItem && (
								<>
									<MenuItem
										fontWeight='700'
										onClick={() => addItemRef.current.click()}
									>
										(+) Add New Item
									</MenuItem>
									<MenuDivider mt={1} mb={0} />
								</>
							)}

							<Scroll maxH={MAX_H}>
								{unselect && (
									<MenuItem
										{...unselectTextCss}
										onClick={() => handleChange({ name: ``, _id: undefined })}
									>
										<i>Unselect</i>
									</MenuItem>
								)}
								{data?.doc?.length === 0 && !isFetching ? (
									<Flex p={3} justify='center' fontSize='sm' color='gray.700'>
										No item found
									</Flex>
								) : (
									renderMenuItems
								)}
							</Scroll>
						</MenuContainer>
					</>
				)}
			</Menu>
		</Flex>
	);
};

export default VDataMenu;
