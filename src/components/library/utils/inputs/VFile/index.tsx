'use client';

import { FC, useRef, useState, useEffect, ChangeEvent } from 'react';
import { Button, InputProps, Input, Link, Flex, Text } from '@chakra-ui/react';
import { FormControl } from '../';
import { Icon, useAddFileMutation } from '../../../';

type InputContainerProps = InputProps & {
	label: string;
	isRequired?: boolean;
	helper?: string;
	value: string | number | undefined;
	placeholder?: any;
};

const VFile: FC<InputContainerProps> = ({
	label,
	isRequired,
	placeholder,
	value,
	helper,
	...props
}) => {
	const ref = useRef(null);
	const [trigger, result] = useAddFileMutation();
	const [file, setFile] = useState<any>(null);
	const onRefClick = () => {
		if (ref.current) {
			(ref.current as any).click();
		}
	};

	const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
		const selectedFile = event.target.files?.[0];
		if (selectedFile) {
			setFile(selectedFile);
			// Create a new FormData object
			const formData = new FormData();

			// Append the file to the FormData object
			formData.append('file', selectedFile);
			formData.append('folder', 'products');

			try {
				const res = await trigger(formData).unwrap();
				const uploadedUrl = res?.data?.url || res?.file?.Location || res?.url;
				if (uploadedUrl && props.onChange) {
					const syntheticEvent = {
						target: {
							name: props?.name,
							value: uploadedUrl,
						},
					} as any;
					props.onChange(syntheticEvent);
				}
			} catch (err) {
				console.error('Upload error:', err);
			}
		}
	};

	const onRemoveFile = () => {
		if (props.onChange) {
			const syntheticEvent = {
				target: {
					name: props?.name,
					value: '',
				},
			} as any;
			props.onChange(syntheticEvent);
		}
	};

	useEffect(() => {
		if (!result?.isLoading && result?.isSuccess && result?.data) {
			if (props.onChange) {
				const uploadedUrl = result?.data?.data?.url || result?.data?.file?.Location || result?.data?.url;
				if (uploadedUrl) {
					const syntheticEvent = {
						target: {
							name: props?.name,
							value: uploadedUrl,
						},
					} as any;
					props.onChange(syntheticEvent);
				}
			}
		}
	}, [result?.isLoading, result?.isSuccess, result?.data]);

	return (
		<FormControl
			isRequired={isRequired}
			label={label}
			helper={helper}>
			<Button
				isDisabled={result?.isLoading}
				isLoading={result?.isLoading}
				loadingText='Uploading'
				spinnerPlacement='start'
				onClick={onRefClick}
				variant='white'
				leftIcon={<Icon name='copy' />}>
				{value ? 'Change File' : 'Upload File'}
			</Button>
			{value && (
				<Flex
					mt={2}
					align='center'
					justify='space-between'
					gap={4}>
					<Link
						{...linkCss}
						href={value}>
						View Uploaded File
					</Link>
					<Flex
						align='center'
						gap={2}
						cursor='pointer'
						onClick={onRemoveFile}>
						<Text fontSize='12px'>Remove File</Text>
						<Icon name='delete' />
					</Flex>
				</Flex>
			)}
			<Input
				ref={ref}
				{...inputCss}
				type='file'
				accept='application/pdf,.pdf'
				placeholder={placeholder ? placeholder : label}
				onChange={handleFileChange}
			/>
		</FormControl>
	);
};

const linkCss: any = {
	fontSize: '12px',
	color: 'blue.500',
	fontWeight: '500',
	isExternal: true,
};

const inputCss: InputProps = {
	display: 'none',
	size: 'sm',
	px: 3,
};

export default VFile;
