import React from 'react';
import {
	VInput,
	InputRow as Row,
	VDataMenu,
} from '@/components/library';
import { formFields } from '.';
import { useToast } from '@chakra-ui/react';

type FormSectionProps = {
	setItems: any;
	handleChange: (e: React.ChangeEvent<HTMLInputElement & HTMLSelectElement>) => void;
	formData: any;
	items: any;
};

const FormSection: React.FC<FormSectionProps> = ({
	handleChange,
	formData,
	items,
	setItems,
}) => {
	const toast = useToast();

	const handleSelectProduct = (e: any) => {
		const { value } = e.target;
		
		if (!formData.warehouseFrom) {
			toast({
				title: 'Error',
				description: 'Please select Warehouse From first',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

		const ifExists = items?.some((item: any) => item?._id === value?._id);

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
		} else {
			const newItem = {
				_id: value?._id,
				stockId: value?._id,
				item: typeof value?.item === 'object' ? value?.item?._id : value?.item,
				variant: value?.variant,
				variantName: value?.variantName,
				variantShortName: value?.variantShortName,
				variantBarcode: value?.variantBarcode,
				code: value?.code,
				name: value?.variantName || value?.item?.name || 'Item',
				inHand: Number(value?.quantity) || 0,
				qty: 1,
				transferredQuantity: 1,
			};

			setItems((prevData: any) => [...prevData, newItem]);
		}
	};

	const formattedValue = formData.date ? new Date(formData.date).toISOString().split('T')[0] : '';

	return (
		<>
			<Row cols='1fr 1fr 1fr 1fr'>
				<VInput
					{...formFields.date}
					value={formattedValue}
					onChange={handleChange}
				/>
				<VDataMenu
					{...formFields.warehouseFrom}
					value={formData.warehouseFrom}
					model='warehouses'
					unselect={false}
					onChange={handleChange}
				/>
				<VDataMenu
					{...formFields.warehouseTo}
					value={formData.warehouseTo}
					model='warehouses'
					unselect={false}
					onChange={handleChange}
				/>
				<VInput
					{...formFields.note}
					value={formData.note}
					type='text'
					onChange={handleChange}
				/>
			</Row>

			<Row gridTemplateColumns='1fr'>
				<VDataMenu
					label={formData.warehouseFrom ? 'Select item' : 'Select Warehouse From to search items'}
					model={formData.warehouseFrom ? `stocks?warehouse=${formData.warehouseFrom}` : 'stocks'}
					type='object'
					menuKey='variantName'
					value={''}
					unselect={false}
					onChange={handleSelectProduct}
					isDisabled={!formData.warehouseFrom}
				/>
			</Row>
		</>
	);
};

export default FormSection;
