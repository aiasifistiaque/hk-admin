import React from 'react';
import {
	VInput,
	InputRow as Row,
	VDataMenu,
	createFormFields,
	VSelect,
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
	handleChange: (e: React.ChangeEvent<HTMLInputElement & HTMLSelectElement>) => void;
	formData: {
		shippingCost: number;
		paidAmount: number;
		date: string;
		customer: string;
		discount: number;
		paymentMethod: string;
		account: string;
		status: string;
		courier: string;
		courierFee: number;
		source: string;
		outlet: string;
	};
	invoice: {
		subTotal: number;
		vat: number;
		total: number;
		shipping: number;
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
		} else {
			const newItem = {
				_id: itemId,
				image: value?.item?.image,
				name: value?.variantName,
				variantId,
				variantName: value?.variantName,
				price: value?.variantPrice,
				cost: value?.variantBuyPrice,
				vat: value?.vat,
				subTotal: value?.variantPrice,
				qty: 1,
				totalStock: value?.quantity,
			};

			setItems((prevData: any) => [...prevData, newItem]);
		}
	};

	const formattedValue = formData.date ? new Date(formData.date).toISOString().split('T')[0] : '';

	return (
		<>
			<Row cols='1fr 1fr 1fr 1fr'>
				<VDataMenu
					{...formFields.customer}
					dataModel={addCustomerModel}
					onChange={handleChange}
					value={formData.customer}
				/>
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
				<VInput
					{...formFields.subTotal}
					value={invoice.subTotal}
					onChange={handleChange}
				/>
			</Row>
			<Row cols='1fr 1fr 1fr 1fr'>
				<VDataMenu
					{...formFields.account}
					value={formData.account}
					unselect={false}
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
					{...formFields.shippingCost}
					value={formData.shippingCost}
					onChange={handleChange}
				/>
				<VInput
					{...formFields.paidAmount}
					value={formData.paidAmount}
					onChange={handleChange}
				/>
			</Row>
			<Row gridTemplateColumns='1fr 1fr 1fr 1fr'>
				<VInput
					{...formFields.dueAmount}
					value={invoice.total - Number(formData.paidAmount || 0)}
					onChange={handleChange}
				/>
				<VInput
					{...formFields.total}
					value={invoice.total}
					onChange={handleChange}
				/>
				<VSelect
					{...formFields.paymentMethod}
					value={formData.paymentMethod}
					onChange={handleChange}>
					<option value=''>Select Method</option>
					<option value='cod'>COD</option>
					<option value='cash'>Cash</option>
					<option value='card'>Card</option>
					<option value='cheque'>Cheque</option>
					<option value='bkash'>bKash</option>
					<option value='nagad'>Nagad</option>
					<option value='other'>other</option>
				</VSelect>
				<VSelect
					{...formFields.status}
					value={formData.status}
					onChange={handleChange}>
					<option value='pending'>Pending</option>
					<option value='processing'>Processing</option>
					<option value='ready-to-ship'>Ready to Ship</option>
					<option value='shipped'>Shipped</option>
					<option value='delivered'>Delivered</option>
					<option value='cancel'>Cancel</option>
				</VSelect>
			</Row>
			<Row gridTemplateColumns='1fr 1fr 1fr 1fr'>
				<VSelect
					{...formFields.courier}
					value={formData.courier}
					onChange={handleChange}>
					<option value=''>Select Courier</option>
					<option value='steadfast'>Steadfast</option>
					<option value='pathao'>Pathao</option>
					<option value='redx'>RedX</option>
					<option value='ecourier'>ECourier</option>
				</VSelect>
				<VInput
					{...formFields.courierFee}
					value={formData.courierFee}
					onChange={handleChange}
				/>
				<VSelect
					{...formFields.source}
					value={formData.source}
					onChange={handleChange}>
					<option value=''>Select Source</option>
					<option value='advertisement'>Advertisement</option>
					<option value='facebook'>Facebook</option>
					<option value='website'>Website</option>
					<option value='whatsapp'>WhatsApp</option>
					<option value='phone-call'>Phone Call</option>
					<option value='offline'>Offline</option>
					<option value='tiktok'>TikTok</option>
				</VSelect>
				<VDataMenu
					label='Add product'
					menuKey='variantName'
					model='stocks'
					type='object'
					subMenuChildren='- Stock: '
					subMenuKey='quantity'
					value={''}
					unselect={false}
					onChange={handleSelectProduct}
				/>
			</Row>
		</>
	);
};

export default FormSection;
