'use client';

import React, { FC, ReactNode } from 'react';
import { Box, useDisclosure } from '@chakra-ui/react';
import { Dialog, DialogBody, DialogCloseButton, DialogHeader, useGetConfigQuery } from '@/components/library';
import DynamicEditModalForm from './DynamicEditModalForm';

type DynamicEditModalProps = {
	path: string;
	id: string;
	doc: any;
	title?: string;
	readonlyFields?: string[];
	children: ReactNode;
};

const DynamicEditModal: FC<DynamicEditModalProps> = ({
	path,
	id,
	doc,
	title,
	readonlyFields = ['category'],
	children,
}) => {
	const { isOpen, onOpen, onClose } = useDisclosure();
	const { data, isFetching } = useGetConfigQuery(path);

	return (
		<>
			<Box as='span' display='inline-flex' onClick={onOpen} cursor='pointer'>
				{children}
			</Box>

			<Dialog isOpen={isOpen} onClose={onClose}>
				<DialogHeader>{title || `Edit ${doc?.name || 'Account'}`}</DialogHeader>
				<DialogCloseButton />
				<DialogBody>
					<DynamicEditModalForm
						fields={data?.form}
						doc={doc}
						path={path}
						id={id}
						readonlyFields={readonlyFields}
						onClose={onClose}
						isFetchingConfig={isFetching}
					/>
				</DialogBody>
			</Dialog>
		</>
	);
};

export default DynamicEditModal;
