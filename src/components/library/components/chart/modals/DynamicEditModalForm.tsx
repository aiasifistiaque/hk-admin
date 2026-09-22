'use client';

import React, { FC } from 'react';
import { ModalFormSection } from '@/components/library';
import FormMainV2 from '@/components/library/create-page/page/form-components/FormMainV2';
import { useEditAccountForm } from './useEditAccountForm';
import DynamicEditModalFooter from './DynamicEditModalFooter';

type DynamicEditModalFormProps = {
	fields: any;
	doc: any;
	path: string;
	id: string;
	readonlyFields?: string[];
	onClose: () => void;
	isFetchingConfig?: boolean;
};

const DynamicEditModalForm: FC<DynamicEditModalFormProps> = ({
	fields,
	doc,
	path,
	id,
	readonlyFields = ['category'],
	onClose,
	isFetchingConfig,
}) => {
	const {
		formData,
		setFormData,
		setChangedData,
		handleSubmit,
		handleKeyDown,
		isLoading,
	} = useEditAccountForm({
		fields,
		doc,
		path,
		id,
		onClose,
	});

	return (
		<form onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
			<ModalFormSection>
				{!isFetchingConfig && fields && (
					<FormMainV2
						readonlyFields={readonlyFields}
						fields={fields}
						formData={formData}
						setFormData={setFormData}
						setChangedData={setChangedData}
						isModal={true}
					/>
				)}
			</ModalFormSection>
			<DynamicEditModalFooter isLoading={isLoading} onClose={onClose} />
		</form>
	);
};

export default DynamicEditModalForm;
