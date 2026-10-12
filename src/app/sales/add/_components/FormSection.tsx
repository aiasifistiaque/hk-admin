import React from 'react';
import {
	VInput,
	InputRow as Row,
	VDataMenu,
	createFormFields,
	VSection,
	VSelect,
	VCheckbox,
	VTextarea,
	VFile,
	Icon,
	ShadowContainer as Container,
} from '@/components/library';
import { formFields } from '.';
import schema from '@/models/supplier/supplier.schema';
import { Text, useToast, Flex, Button, Grid } from '@chakra-ui/react';

const addSupplierModel = createFormFields({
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
		e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
	) => void;
	formData: {
		shippingCost: number;
		paidAmount: number;
		date: string;
		customer: string;
		discount: number;
		discountType: string;
		paymentMethod: string;
		warehouse: string;
		deliverLater: boolean;
		deliveryDate: string;
		deliveryTime: string;
		delivered: boolean;
		roundUpDiscount?: number;
		note: string;
		attachment: string;
	};
	invoice: {
		subTotal: number;
		vat: number;
		total: number;
		shipping: number;
		discount: number;
	};
	items: any;
	table?: React.ReactNode;
};

const FormSection: React.FC<FormSectionProps> = ({
	handleChange,
	formData,
	invoice,
	items,
	setItems,
	table,
}) => {
	const toast = useToast();

	const handleSelectProduct = (e: any) => {
		const { value } = e.target;
		const ifExists = items?.some((item: any) =>
			value?.variant
				? item?.variantId?.toString() === value?.variant?.toString()
				: item?._id?.toString() === (value?.item || value?._id)?.toString()
		);

		if (value?.quantity < 1) {
			toast({
				title: 'Error',
				description: 'Item is Out of stock',
				status: 'error',
				duration: 5000,
				isClosable: true,
				position: 'top-right',
			});
			return;
		}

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
				_id: value?.item?._id || value?.item || value?._id,
				image: value?.image || value?.item?.image,
				name: value?.variantName || value?.item?.name || value?.name || 'Product',
				price: value?.variantPrice ?? value?.item?.price ?? 0,
				cost: value?.variantBuyPrice ?? value?.item?.buyPrice ?? 0,
				vat: value?.vat || value?.item?.vat || 0,
				subTotal: value?.variantPrice ?? value?.item?.price ?? 0,
				qty: 1,
				totalStock: value?.quantity,
				variantId: value?.variant,
			};

			console.log('[FORM] Added item:', {
				_id: newItem._id,
				variantId: newItem.variantId,
				name: newItem.name,
				fullValue: value,
			});

			setItems((prevData: any) => [...prevData, newItem]);
		}
	};

	const formattedValue = formData.date
		? new Date(formData.date).toISOString().split('T')[0]
		: '';

	const handleDiscountTypeToggle = () => {
		const syntheticEvent = {
			target: {
				name: 'discountType',
				value: formData.discountType === 'percentage' ? 'flat' : 'percentage',
			},
		} as any;
		handleChange(syntheticEvent);
	};

	return (
		<Flex direction="column" gap={4}>
			{/* 1. Top Info Section */}
			<Section>
				<Row cols='1fr 1fr 1fr 1fr'>
					<VDataMenu
						{...formFields.warehouse}
						onChange={handleChange}
						value={formData.warehouse}
					/>
					<VDataMenu
						{...formFields.customer}
						dataModel={addSupplierModel}
						onChange={handleChange}
						value={formData.customer}
					/>
					<VInput
						{...formFields.date}
						value={formattedValue}
						onChange={handleChange}
					/>
					<VFile
						{...formFields.attachment}
						value={formData.attachment}
						onChange={handleChange}
					/>
				</Row>
			</Section>

			{/* 2. Add Product Section */}
			<Section>
				<Grid templateColumns="1fr" gap={4}>
					{formData?.warehouse ? (
						<VDataMenu
							label='Add Product'
							menuKey='variantName'
							model={`stocks?warehouse=${formData.warehouse}&inStock=true`}
							inStockOnly={true}
							type='object'
							subMenuChildren='- Stock: '
							subMenuKey='quantity'
							value={''}
							unselect={false}
							onChange={handleSelectProduct}
						/>
					) : (
						<Flex align="flex-start" pb={2}>
							<Text color='red' fontWeight='600' fontSize="sm">
								Please select warehouse first to add products
							</Text>
						</Flex>
					)}
				</Grid>
			</Section>

			{/* 3. Table */}
			{table && table}

			{/* 4. Financials & Totals Row */}
			<Section>
				<Flex direction="column" gap={6}>
					<Row gridTemplateColumns='1fr 1fr 1fr 1fr'>
						<VDataMenu
							{...formFields.paymentMethod}
							model='assets'
							value={formData.paymentMethod}
							unselect={false}
							onChange={handleChange}
						/>
						<VInput
							{...formFields.subTotal}
							value={invoice.subTotal}
							onChange={handleChange}
						/>
						<VInput
							{...formFields.shippingCost}
							value={formData.shippingCost}
							onChange={handleChange}
						/>
						<VInput
							{...formFields.vat}
							value={invoice.vat}
							onChange={handleChange}
						/>
					</Row>

					<Row cols='1fr 1fr 1fr 1fr 1fr'>
						<VInput
							{...formFields.paidAmount}
							value={formData.paidAmount}
							onChange={handleChange}
						/>
						<Flex align="flex-end" gap={2}>
							<Flex flex={1}>
								<VInput
									{...formFields.discount}
									value={formData.discount}
									onChange={handleChange}
								/>
							</Flex>
							<Button
								size="sm"
								variant="outline"
								colorScheme="teal"
								mb="2px"
								onClick={handleDiscountTypeToggle}
								title={`Switch to ${formData.discountType === 'percentage' ? 'Flat' : 'Percentage'}`}
							>
								{formData.discountType === 'percentage' ? '%' : '৳'}
							</Button>
						</Flex>
						<VInput
							{...formFields.roundUpDiscount}
							value={formData.roundUpDiscount}
							onChange={handleChange}
						/>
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
					</Row>
				</Flex>
			</Section>

			{/* 5. Deliver Later Checkbox Section */}
			<Section>
				<Grid templateColumns="1fr 1fr 1fr 1fr" gap={4} alignItems="flex-end">
					<VCheckbox
						{...formFields.deliverLater}
						value={formData.deliverLater}
						onChange={handleChange}
					/>
					{formData.deliverLater && (
						<>
							<VInput
								{...formFields.deliveryDate}
								value={formData.deliveryDate}
								onChange={handleChange}
							/>
							<VInput
								{...formFields.deliveryTime}
								value={formData.deliveryTime}
								onChange={handleChange}
							/>
							<VCheckbox
								{...formFields.delivered}
								value={formData.delivered}
								onChange={handleChange}
							/>
						</>
					)}
				</Grid>
			</Section>
		</Flex>
	);
};

const Section = ({ children }: { children: React.ReactNode }) => (
	<Grid
		gridTemplateColumns={{ base: '1fr', md: '1fr' }}
		gap={4}>
		<Container>{children}</Container>
	</Grid>
);

export default FormSection;
