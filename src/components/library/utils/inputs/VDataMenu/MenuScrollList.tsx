import { FC } from 'react';
import { Flex } from '@chakra-ui/react';
import { Scroll, MenuItem, ItemOfDataMenu } from '../../..';
import { unselectTextCss, MAX_H } from './styles';

const getNestedValue = (obj: any, path: string) => {
	return path.split('.').reduce((acc, part) => acc?.[part], obj);
};

interface MenuScrollListProps {
	unselect?: boolean;
	isFetching?: boolean;
	items: any[];
	menuKey: string;
	subMenuChildren?: string;
	subMenuKey?: string;
	onSelect: (item: any) => void;
}

const MenuScrollList: FC<MenuScrollListProps> = ({
	unselect = true,
	isFetching,
	items,
	menuKey,
	subMenuChildren,
	subMenuKey,
	onSelect,
}) => {
	return (
		<Scroll maxH={MAX_H}>
			{unselect && (
				<MenuItem
					{...unselectTextCss}
					onClick={() => onSelect({ name: '', _id: undefined })}
				>
					<i>Unselect</i>
				</MenuItem>
			)}
			{items?.length === 0 && !isFetching ? (
				<Flex p={3} justify='center' fontSize='sm' color='gray.700'>
					No item found
				</Flex>
			) : (
				items.map((item: any, i: number) => (
					<ItemOfDataMenu
						cursor='pointer'
						id={item?._id}
						key={item?._id || i}
						onClick={() => onSelect(item)}
					>
						{getNestedValue(item, menuKey) || item?.item?.name || item?.name || 'Item'}{' '}
						{subMenuChildren &&
							subMenuKey &&
							`${subMenuChildren} ${getNestedValue(item, subMenuKey)}`}
					</ItemOfDataMenu>
				))
			)}
		</Scroll>
	);
};

export default MenuScrollList;
