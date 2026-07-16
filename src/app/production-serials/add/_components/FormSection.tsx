import React from 'react';
import {
	VInput,
	InputRow as Row,
	VDataMenu,
} from '@/components/library';
import formFields from './formFields';

type FormSectionProps = {
	handleChange: (e: any) => void;
	formData: any;
};

const FormSection: React.FC<FormSectionProps> = ({
	handleChange,
	formData,
}) => {

	const formattedValue = formData.date ? new Date(formData.date).toISOString().split('T')[0] : '';

	return (
		<Row cols='1fr 1fr'>
			<VInput
				{...formFields.date}
				value={formattedValue}
				onChange={handleChange}
			/>
			<VDataMenu
				{...formFields.outlet}
				value={formData.outlet}
				unselect={true}
				onChange={handleChange}
			/>
		</Row>
	);
};

export default FormSection;
