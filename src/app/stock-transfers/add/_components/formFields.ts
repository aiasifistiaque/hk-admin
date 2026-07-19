const formFields = {
	date: {
		name: 'date',
		label: 'Date',
		type: 'date',
		isRequired: true,
	},
	warehouseFrom: {
		name: 'warehouseFrom',
		label: 'Warehouse From',
		isRequired: true,
		model: 'warehouses',
	},
	warehouseTo: {
		name: 'warehouseTo',
		label: 'Warehouse To',
		isRequired: true,
		model: 'warehouses',
	},
	note: {
		name: 'note',
		label: 'Note',
	},
};

export default formFields;
