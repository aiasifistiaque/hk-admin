'use client';

import { FormEvent, KeyboardEvent, useEffect, useState } from 'react';
import { useCustomToast, useUpdateByIdMutation } from '@/components/library';

type UseEditAccountFormProps = {
	fields: any;
	doc: any;
	path: string;
	id: string;
	onClose: () => void;
};

export const useEditAccountForm = ({
	fields,
	doc,
	path,
	id,
	onClose,
}: UseEditAccountFormProps) => {
	const [formData, setFormData] = useState<any>(doc || {});
	const [changedData, setChangedData] = useState<Record<string, any>>({});
	const [updateApi, result] = useUpdateByIdMutation();

	useEffect(() => {
		if (doc) {
			setFormData(doc);
			setChangedData({});
		}
	}, [doc]);

	useCustomToast({
		successText: 'Information Updated Successfully',
		...result,
	});

	useEffect(() => {
		if (result.isSuccess && !result.isLoading) {
			result.reset();
			onClose();
		}
	}, [result.isSuccess, result.isLoading, onClose, result]);

	const handleKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
		if (e.key === 'Enter') e.preventDefault();
	};

	const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		e.stopPropagation();

		if (result.isLoading) return;
		if (Object.keys(changedData).length === 0) {
			onClose();
			return;
		}

		const allowedFields = fields?.filter((f: any) => !f?.isExcluded);
		const filteredUpdates: Record<string, any> = {};

		Object.keys(changedData).forEach(key => {
			if (!allowedFields || allowedFields.some((f: any) => f?.name === key)) {
				filteredUpdates[key] = changedData[key];
			}
		});

		updateApi({
			path,
			id,
			body: Object.keys(filteredUpdates).length > 0 ? filteredUpdates : changedData,
			invalidate: [path],
		});
	};

	return {
		formData,
		setFormData,
		setChangedData,
		handleSubmit,
		handleKeyDown,
		isLoading: result.isLoading,
	};
};
