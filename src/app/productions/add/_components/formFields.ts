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
	template: {
		name: 'template',
		label: 'Search Template',
		model: 'production-templates',
	},
	note: {
		name: 'note',
		label: 'Note',
	},
};

export default formFields;
