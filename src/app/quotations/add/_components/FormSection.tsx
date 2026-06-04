import React from 'react';
import {
	VInput,
	InputRow as Row,
	VDataMenu,
	createFormFields,
} from '@/components/library';
import { formFields } from '.';
import schema from '@/models/customer/schema';
import { useToast } from '@chakra-ui/react';

const addCustomerModel = createFormFields({
	schema,
	layout: [
		{
			sectionTitle: 'Customer Information',
			fields: ['name', 'email', 'phone'],
		},
	],
});

type FormSectionProps = {
	setItems: any;
	handleChange: (
		e: React.ChangeEvent<HTMLInputElement & HTMLSelectElement>,
	) => void;
	formData: {
		date: string;
		customer: string;
		discount: number;
		outlet: string;
	};
	invoice: {
		subTotal: number;
		vat: number;
		total: number;
		discount: number;
	};
	items: any;
};

const FormSection: React.FC<FormSectionProps> = ({
	handleChange,
	formData,
	invoice,
	items,
	setItems,
}) => {
	const toast = useToast();

	const handleSelectProduct = (e: any) => {
		const { value } = e.target;
		const itemId = value?.item?._id || value?.item || value?._id;
		const variantId = value?.variant?._id || value?.variant || '';
		const ifExists = items?.some(
			(item: any) => item?._id === itemId && item?.variantId === variantId,
		);

		if (ifExists) {
			toast({
				title: 'Error',
				description: 'Item already added',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		const newItem = {
			_id: itemId,
			image: value?.item?.image,
			name: value?.variantName,
			variantId,
			variantName: value?.variantName,
			price: value?.variantPrice,
			vat: value?.vat,
			subTotal: value?.variantPrice,
			qty: 1,
			totalStock: Number.MAX_SAFE_INTEGER,
		};

		setItems((prevData: any) => [...prevData, newItem]);
	};

	const formattedValue = formData.date
		? new Date(formData.date).toISOString().split('T')[0]
		: '';

	return (
		<>
			<Row cols='1fr 1fr 1fr 1fr'>
				<VInput
					{...formFields.date}
					value={formattedValue}
					onChange={handleChange}
				/>
				<VDataMenu
					{...formFields.outlet}
					onChange={handleChange}
					value={formData.outlet}
				/>
				<VDataMenu
					{...formFields.customer}
					dataModel={addCustomerModel}
					onChange={handleChange}
					value={formData.customer}
				/>
				<VDataMenu
					label='Add Product'
					menuKey='variantName'
					model='stocks'
					type='object'
					subMenuChildren='- Stock: '
					subMenuKey='quantity'
					value=''
					unselect={false}
					onChange={handleSelectProduct}
				/>
			</Row>
			<Row cols='1fr 1fr 1fr 1fr'>
				<VInput
					{...formFields.subTotal}
					value={invoice.subTotal}
					onChange={handleChange}
				/>
				<VInput
					{...formFields.vat}
					value={invoice.vat}
					onChange={handleChange}
				/>
				<VInput
					{...formFields.discount}
					value={formData.discount}
					onChange={handleChange}
				/>
				<VInput
					{...formFields.total}
					value={invoice.total}
					onChange={handleChange}
				/>
			</Row>
		</>
	);
};

export default FormSection;
