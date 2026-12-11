'use client';

import React, { FC, ReactNode, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

// Direct imports instead of barrel export
import { useAppDispatch, useAppSelector } from '../../hooks/useReduxHooks';
import CustomTable from '../../components/table/CustomTable';
import Layout from '../../nav/Layout';
import Toast from '../../components/toast/Toast';
import Headers from '../../components/table/table-components/header/Headers';
import TableRowComponent from '../../components/table/table-components/row/TableRowComponent';
import { setFields, setPreferences } from '../../store/slices/tableSlice';
import { useGetAllQuery, useGetConfigQuery, useGetSelfQuery, useGetRouteQuery } from '../../store';
import Column from '../../containers/Column';
import ServerPageHeading from '../../components/table/ServerPageHeading';
import SingleTypePage from './SingleTypePage';
import { IS_ACCOUNTING_PANEL } from '../../config/lib/constants/panel';
import { listSpecOf, specColumns, specSchema } from '../../accounting/listSpecs';
import ListBar from '../../accounting/ListBar';
import { specForm } from '../../accounting/formSpecs';
import { ListNounContext } from '../../components/table/table-components/pagination/ResultContainer';

type TableProps = {
	route: string;
	// Frontend-only row-menu entries (e.g. a 'custom' item backed by a real
	// component) appended to the backend-authored `table.menu`, since the
	// backend config is plain JSON and can't carry a component reference.
	extraMenu?: any[];
	/** Shown between the heading and the table (Website → SEO's health card). */
	above?: ReactNode;
};

// Define the PageTable component
const ServerPage: FC<TableProps> = ({ route, extraMenu, above }) => {
	const { page, limit, search, sort, filters, preferences, selectedItems }: any = useAppSelector(
		(state: any) => state.table
	);

	const [schema, setSchema] = useState<any>(null);
	const { data: table, isFetching: routeLoading } = useGetRouteQuery(route);
	const { data: schemaData, isFetching: schemaLoading } = useGetConfigQuery(route);

	const dispatch = useAppDispatch();
	const [col, setCol] = useState<number>(5);
	const router = useRouter();
	// Mint Accounting: DiziCashier's title, columns, quick buttons and filter boxes for this page (AC-12).
	const pathname = usePathname() || '';
	const kind = useSearchParams()?.get('kind');
	const spec = IS_ACCOUNTING_PANEL ? listSpecOf(pathname, route, kind) : null;
	// The add form of a page kept to its own rows (Customers, Suppliers, Services): the page's
	// own values are set and not asked again (accounting/listSpecs `fixed`, formSpecs).
	const addForm = useMemo(
		() => (spec?.fixed ? specForm(route, schemaData?.form, spec.fixed) : schemaData?.form),
		[route, schemaData, spec]
	);

	useEffect(() => {
		if (schemaData) {
			const tableFields = specSchema(schemaData?.table, spec);
			setSchema(tableFields);
			const defaultFields = tableFields
				? tableFields?.filter((item: any) => item.type !== 'menu').map((item: any) => item?.dataKey)
				: [];
			dispatch(setFields(defaultFields));
		}
	}, [schemaData, schemaLoading, spec]);

	const selectable = table?.select?.show ? true : false;
	const tableFilters = table?.filters !== undefined ? table?.filters : true;
	// Mint Accounting: the page's Action column in DiziCashier's words (accounting/listSpecs `menu`), else the route's own.
	const baseMenu = spec?.menu || table?.menu;
	const menu = extraMenu?.length ? [...(baseMenu || []), ...extraMenu] : baseMenu;
	// Get the table state from the redux store
	const { data: rawData, isLoading, isError, error, isSuccess } = useGetAllQuery(
		{
			page,
			limit: table?.limit || limit,
			search,
			sort,
			filters: spec?.fixed || spec?.where
				? { ...(table?.preFilters ?? (tableFilters ? filters : {})), ...spec.fixed, ...spec.where }
				: table?.preFilters ?? (tableFilters ? filters : null),
			path: route,
		},
		{
			skip: !table || table?.single,
			pollingInterval: 10000, // Poll every 10 seconds (set your desired interval in ms)
		}
	);

	// An online order from a storefront account has no Customer record behind it, only the name it was placed under.
	const data = useMemo(() => {
		if (route !== 'sales' || !rawData?.doc) return rawData;
		return {
			...rawData,
			doc: rawData.doc.map((d: any) => {
				const name = d?.customerName || d?.shippingAddress?.name;
				return !d?.customer && name ? { ...d, customer: { name, phone: d.phone } } : d;
			}),
		};
	}, [rawData, route]);

	const { data: userData } = useGetSelfQuery({});

	useEffect(() => {
		if (table?.preferences) {
			dispatch(setPreferences(table?.preferences));
			setCol(table?.preferences.length + 1);
			if (table?.hidePreferences) {
				return;
			}
		}
		const defaultPreferences =
			specColumns(schema, spec) ||
			(schema ? schema?.filter((item: any) => item.default).map((item: any) => item?.dataKey) : []);
		if (userData && userData?.preferences) {
			const preference = userData?.preferences[table?.path];
			const value = preference && preference?.length > 0 ? preference : defaultPreferences;
			dispatch(setPreferences(value));
			setCol(value.length + 1);
		}
	}, [userData, table, schema, spec]);

	// Create the table headers
	const header = (
		<Headers
			selectable={selectable}
			fields={preferences}
			tableData={schema}
			isLoading={schemaLoading || isLoading}
			data={data?.doc}
			showMenu={menu ? true : false}
		/>
	);
	// Create the table body by mapping over the data and creating a TableRowComponent for each item
	const body = data?.doc?.map((item: any) => (
		<TableRowComponent
			onClick={() => table?.clickable && router.push(`${table?.toPath}/${item?._id}`)}
			selectable={selectable}
			fields={preferences}
			item={item}
			data={schema}
			menu={menu}
			path={table?.path}
			key={item?._id}
			clickable={table?.clickable}
		/>
	));

	// A single type opens its one record (docs/cms D2).
	if (table?.single)
		return (
			<SingleTypePage
				route={route}
				title={table?.title}
			/>
		);

	// Return the layout, page heading, table, and toast components
	return (
		<ListNounContext.Provider value={spec?.noun || null}>
			<Layout
				pb='32px'
				showFooter={false}
				title={spec?.title || table?.title}
				path={route}>
				<Column gap={2}>
					<ServerPageHeading
						isLoading={!table}
						data={addForm}
						defaults={spec?.fixed}
						table={table}
						title={spec?.title || table?.title} //Heading of the page
						button={spec?.add || table?.button?.title} //Button Title
						href={table?.button?.path} //Page where button would redirect to
						isModal={table?.button?.isModal || table?.isModal} //If create page should be modal
						path={table?.path} //Path of the table
						export={table?.export} //If export button should be displayed
					/>
					{above}
					{spec && <ListBar spec={spec} />}

					<CustomTable
						schema={schema} //Schema of the table
						search={table?.search} //Hide search bar
						showFilters={table?.filters} //Hide filters
						filters={table?.path} //Name of the filters
						col={col} //No of columns for skeleton
						isLoading={!table || schemaLoading || isLoading} //Loading state of the table
						header={header} //Header of the table
						data={isSuccess && data} //Data to be displayed in the table
						preferences={table?.preferences} //Preferences for the table
						path={table?.path} //Path of the table
						hidePreferences={table?.hidePreferences} //Hide preferences
						selectedItems={selectedItems} //Selected items
						isError={isError} //If error while fetching data
						select={table?.select} //Select menu
						error={error} //Error message
						table={table}>
						<>{body}</>
					</CustomTable>
				</Column>
			</Layout>
			{/* Toast component to display error */}
			<Toast
				error={error}
				isError={isError}
			/>
		</ListNounContext.Provider>
	);
};

export default ServerPage;
