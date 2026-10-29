'use client';

import { useState, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useGetAllQuery, useGetQuery } from '@/components/library';
import { exportToWord, exportToExcel, printA4Pdf, downloadA4Pdf } from '../_utils';

export const useTodaysTransactionReport = () => {
	const [dateRange, setDateRange] = useState<'today' | 'yesterday' | 'custom'>('today');
	const [customDate, setCustomDate] = useState<string>('');
	const [selectedOutlet, setSelectedOutlet] = useState<string>('all');
	const [dateError, setDateError] = useState<string | null>(null);
	const [zoom, setZoom] = useState<number>(100);
	const [page, setPage] = useState<number>(1);
	const [searchTerm, setSearchTerm] = useState<string>('');
	const [isExporting, setIsExporting] = useState<boolean>(false);
	const [hasGenerated, setHasGenerated] = useState<boolean>(true);

	const token = useSelector((state: any) => state.auth?.token);
	const { data: outletsData } = useGetAllQuery({ path: 'outlets', limit: 100 });
	const outlets = useMemo(() => outletsData?.doc || [], [outletsData]);

	const queryPath = useMemo(() => {
		const params = new URLSearchParams({ dateRange });
		if (dateRange === 'custom' && customDate) params.append('date', customDate);
		if (selectedOutlet && selectedOutlet !== 'all') params.append('outlet', selectedOutlet);
		return `todaystransactions/report?${params.toString()}`;
	}, [dateRange, customDate, selectedOutlet]);

	const skip = !hasGenerated || (dateRange === 'custom' && !customDate);
	const { data: reportData, isFetching: isReportFetching, refetch } = useGetQuery({ path: queryPath }, { skip });

	const handleGenerate = useCallback(() => {
		if (dateRange === 'custom' && !customDate) { setDateError('Date is required'); return; }
		setDateError(null);
		setHasGenerated(true);
		refetch();
	}, [dateRange, customDate, refetch]);

	const filteredRows = useMemo(() => {
		const rows: any[] = reportData?.doc || [];
		if (!searchTerm.trim()) return rows;
		const lower = searchTerm.toLowerCase();
		return rows.filter((r) => r.slipNo?.toLowerCase().includes(lower) || r.customerName?.toLowerCase().includes(lower) || String(r.amount).includes(lower));
	}, [reportData, searchTerm]);

	const totalAmount = useMemo(() => filteredRows.reduce((acc, row) => acc + (row.amount || 0), 0), [filteredRows]);
	const reportDate = reportData?.date || customDate || new Date().toISOString().split('T')[0];
	const filename = `Todays_Transaction_Report_${reportDate}`;

	const handlePrint = useCallback(() => printA4Pdf({ dateRange, date: customDate, outlet: selectedOutlet, token }), [dateRange, customDate, selectedOutlet, token]);
	const handleExportPdf = useCallback(async () => {
		setIsExporting(true);
		try { await downloadA4Pdf({ dateRange, date: customDate, outlet: selectedOutlet, token, filename }); }
		finally { setIsExporting(false); }
	}, [dateRange, customDate, selectedOutlet, token, filename]);

	return {
		dateRange, setDateRange, customDate, setCustomDate, selectedOutlet, setSelectedOutlet,
		dateError, setDateError, zoom, setZoom, page, setPage, searchTerm, setSearchTerm,
		outlets, reportData, isReportFetching, filteredRows, totalAmount, isExporting, hasGenerated,
		handleGenerate, handleExportPdf, handlePrint, refetch,
		handleExportWord: useCallback(() => exportToWord(filteredRows, reportDate, totalAmount, filename), [filteredRows, reportDate, totalAmount, filename]),
		handleExportExcel: useCallback(() => exportToExcel(filteredRows, reportDate, totalAmount, filename), [filteredRows, reportDate, totalAmount, filename]),
		handleCancel: useCallback(() => { setDateRange('today'); setCustomDate(''); setSelectedOutlet('all'); setDateError(null); setSearchTerm(''); setHasGenerated(true); }, []),
	};
};
