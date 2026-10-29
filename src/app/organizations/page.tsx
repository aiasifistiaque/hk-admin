'use client';

import React from 'react';
import { NextPage } from 'next';
import { ServerPageTable, ServerTableObjectProps } from '@/components/library';

const table: ServerTableObjectProps = {
	title: 'Organization list',
	path: 'organizations',
	export: true,
	button: {
		title: '+Add',
		isModal: true,
	},
	menu: [
		{
			title: 'Edit Details',
			type: 'edit-server-modal',
		},
		{ type: 'delete', title: 'Delete' },
	],
};

const Page: NextPage = () => {
	return <ServerPageTable table={table} />;
};

export default Page;

