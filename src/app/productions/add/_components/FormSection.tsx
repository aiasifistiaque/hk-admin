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
	setRawMaterials: any;
	setFinishedGoods: any;
};

const FormSection: React.FC<FormSectionProps> = ({
	handleChange,
	formData,
	setRawMaterials,
	setFinishedGoods,
}) => {

	const handleTemplateSelect = (e: any) => {
		const { value } = e.target;
		
		// Set the template ID in formData
		handleChange({
			target: { name: 'template', value: value?._id }
		});

		// If a template is selected, populate raw materials and finished goods
		if (value && typeof value === 'object') {
			if (value.rawMaterials) {
				const formattedRaw = value.rawMaterials.map((rm: any) => ({
					_id: rm.item,
					name: rm.name,
					qty: rm.qty || 1,
				}));
				setRawMaterials(formattedRaw);
			}
			if (value.finishedGoods) {
				const formattedFinished = value.finishedGoods.map((fg: any) => ({
					_id: fg.item,
					name: fg.name,
					qty: fg.qty || 1,
				}));
				setFinishedGoods(formattedFinished);
			}
		}
	};

	const formattedValue = formData.date ? new Date(formData.date).toISOString().split('T')[0] : '';

	return (
		<Row cols='1fr 1fr 1fr'>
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
			<VDataMenu
				{...formFields.template}
				value={formData.template}
				type='object'
				menuKey='name'
				unselect={true}
				onChange={handleTemplateSelect}
			/>
		</Row>
	);
};

export default FormSection;
