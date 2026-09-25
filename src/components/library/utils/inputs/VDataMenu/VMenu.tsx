'use client';

import {
	Menu,
	MenuGroup,
	Flex,
	Input,
	useDisclosure,
	MenuDivider,
	Button,
	Text,
	Popover,
	PopoverTrigger,
	PopoverContent,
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
} from '../../..';

import { VDataMenuProps } from './types';
import { hiddenInputCss, searchInputCss, unselectTextCss, MAX_H, WIDTH } from './styles';

const VDataMenu: FC<VDataMenuProps> = ({
	label,
	item,
	isRequired,
	placeholder,
	value,
	helper,
	model,
	dataModel,
	hideNew = false,
	field,
	form,
	type = 'value',
	dataKey = '_id',
	menuKey = 'name',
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

	const [title, setTitle] = useState<string>(`Select ${label}`);
	const [search, setSearch] = useState<string>('');

	const { data, isFetching, isError, error, isSuccess } = useGetAllQuery({
		path: model,
		limit: '999',
		sort: 'name',
		search,
	});

	const handleSearch = (e: any) => {
		setSearch(e.target.value);
	};

	const handleChange = (e: any) => {
		if (props.onChange) {
			const event = {
				target: {
					name: props.name,
					value: type == 'object' ? e : e?._id,
				},
			} as any;
			props.onChange(event);
		}
		setTitle(e?.name);
		onClose();
	};

	const rawItems: any[] = data?.doc || [];
	const items = uniqueBy
		? rawItems.filter((item: any, index: number, self: any[]) => {
				const val = item?.[uniqueBy];
				if (!val) return true;
				return index === self.findIndex((t: any) => t?.[uniqueBy] === val);
		  })
		: rawItems;

	const renderMenuItems = items.map((item: any, i: number) => (
		<ItemOfDataMenu
			cursor='pointer'
			id={item?._id}
			key={i}
			onClick={() => handleChange(item)}>
			{item?.[menuKey]} {menuAddOnKey && `(${item?.[menuAddOnKey]})`}
		</ItemOfDataMenu>
	));

	const getNameById = (id: string | undefined) => {
		const item = data?.doc?.find((item: any) => item._id === id);
		return item?.[menuKey] || item?.name || id;
	};

	const inputRef = useRef<any>(null);
	const btnRef = useRef<any>(null);
	const addItemRef = useRef<any>(null);

	useEffect(() => {
		if (isOpen) {
			if (inputRef.current) inputRef.current.focus();
		}
	}, [isOpen, onOpen, onClose]);

	const canAddItem = item?.addItem || item?.schema?.addItem;
	const targetModel = model || item?.model || item?.schema?.model;

	return (
		<Flex w='full'>
			{dataModel && (
				<CreateModal
					data={dataModel}
					path={model}
					trigger={
						<Button
							display='none'
							ref={btnRef}>
							Add new {targetModel}
						</Button>
					}
					type='post'
				/>
			)}
			{canAddItem && (
				<CreateServerModal
					onNewItemAdd={(item: any) => handleChange(item)}
					path={targetModel}
					trigger={
						<Button
							display='none'
							ref={addItemRef}>
							Add New Item
						</Button>
					}
				/>
			)}
			<Popover onClose={closeMenu}>
				<PopoverTrigger>
					<Button
						value={value}
						isActive={isOpen}>
						{value ? getNameById(value) : `Select ${label}`}
					</Button>
				</PopoverTrigger>
				<PopoverContent>
					<FormControl
						isRequired={isRequired}
						label={label}
						helper={helper}
						w='full'>
						<Input
							ref={inputRef}
							isRequired={isRequired}
							value={value}
							{...hiddenInputCss}
							{...props}
						/>
					</FormControl>

					<MenuGroup>
						<Flex
							p={1}
							py={0.5}>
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
							<MenuItem onClick={() => btnRef.current.click()}>Add new {model}</MenuItem>
							<MenuDivider
								mt={1}
								mb={0}
							/>
						</>
					)}
					{canAddItem && (
						<>
							<MenuItem
								fontWeight='700'
								onClick={() => addItemRef.current.click()}>
								(+) Add New Item
							</MenuItem>
							<MenuDivider
								mt={1}
								mb={0}
							/>
						</>
					)}

					<Scroll maxH={MAX_H}>
						{unselect && (
							<MenuItem
								{...unselectTextCss}
								onClick={() => handleChange({ name: ``, _id: undefined })}>
								<i>Unselect</i>
							</MenuItem>
						)}
						{renderMenuItems}
					</Scroll>
				</PopoverContent>
			</Popover>
		</Flex>
	);
};

export default VDataMenu;
