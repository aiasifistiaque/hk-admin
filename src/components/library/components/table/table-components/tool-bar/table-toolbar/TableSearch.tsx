import { useState, useRef, useEffect } from 'react';
import { Button, Input, InputGroup, InputRightAddon } from '@chakra-ui/react';
import { TbX } from 'react-icons/tb';

import { useAppDispatch } from '../../../../../hooks';
import { updateTable } from '../../../../../store';
import { inputGroupCss, inputCss, addOnCss } from './TableSearch.styles';

const TableSearch = () => {
	const [value, setValue] = useState<string>('');
	const dispatch = useAppDispatch();
	const inputRef = useRef<HTMLInputElement>(null);
	const btnRef = useRef<any>(null);

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.altKey && e.key.toLowerCase() === 'ƒ') {
				e.preventDefault();
				inputRef.current?.focus();
			}
			if (e.metaKey && e.key.toLowerCase() === 'f') {
				e.preventDefault();
				inputRef.current?.focus();
			}
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, []);

	const handleSearch = () => {
		const cleanSearch = value.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
		dispatch(updateTable({ search: cleanSearch }));
	};

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const val = e.target.value;
		setValue(val);
		const cleanSearch = val.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
		
		if (cleanSearch.length >= 2 || cleanSearch.length === 0) {
			dispatch(updateTable({ search: cleanSearch }));
		}
	};

	const handleClear = () => {
		setValue('');
		dispatch(updateTable({ search: '' }));
		inputRef.current?.focus();
	};

	const enterClicked = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter') handleSearch();
	};

	return (
		<InputGroup {...inputGroupCss}>
			<Input
				ref={inputRef}
				type='text'
				{...inputCss}
				value={value}
				onKeyDown={enterClicked}
				onChange={handleChange}
			/>
			<InputRightAddon
				ref={btnRef}
				as={Button}
				onClick={handleClear}
				colorScheme='gray'
				_dark={{ bg: 'container.dark' }}
				{...addOnCss}>
				<TbX size={16} />
			</InputRightAddon>
		</InputGroup>
	);
};

export default TableSearch;
