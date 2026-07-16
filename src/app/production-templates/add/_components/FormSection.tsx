import React from 'react';
import {
	VInput,
	InputRow as Row,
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
	return (
		<Row cols='1fr'>
			<VInput
				{...formFields.name}
				value={formData.name}
				onChange={handleChange}
			/>
		</Row>
	);
};

export default FormSection;
