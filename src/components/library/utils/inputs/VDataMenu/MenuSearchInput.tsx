import { FC, useEffect, RefObject } from 'react';
import { Flex, Input, MenuGroup } from '@chakra-ui/react';
import { searchInputCss } from './styles';

interface MenuSearchInputProps {
	isOpen: boolean;
	value: string;
	onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
	onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
	inputRef: RefObject<any>;
}

const MenuSearchInput: FC<MenuSearchInputProps> = ({
	isOpen,
	value,
	onChange,
	onKeyDown,
	inputRef,
}) => {
	useEffect(() => {
		if (isOpen) {
			const timer = setTimeout(() => {
				inputRef.current?.focus();
				inputRef.current?.select();
			}, 40);
			return () => clearTimeout(timer);
		}
	}, [isOpen, inputRef]);

	return (
		<MenuGroup>
			<Flex p={1} py={0.5}>
				<Input
					ref={inputRef}
					{...searchInputCss}
					value={value}
					onChange={onChange}
					onKeyDown={onKeyDown}
					autoFocus
				/>
			</Flex>
		</MenuGroup>
	);
};

export default MenuSearchInput;
