const formFields = {
	date: {
		name: 'date',
		label: 'Production Date',
		type: 'date',
		isRequired: true,
	},
	outlet: {
		name: 'outlet',
		label: 'Outlet',
		model: 'outlets',
	},
	note: {
		name: 'note',
		label: 'Note',
	},
};

export default formFields;
