const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND || 'http://localhost:5000';

export const printA4Pdf = async (params: { dateRange: string; date?: string; outlet?: string; token?: string }) => {
	try {
		const query = new URLSearchParams({ dateRange: params.dateRange });
		if (params.date) query.append('date', params.date);
		if (params.outlet && params.outlet !== 'all') query.append('outlet', params.outlet);

		const res = await fetch(`${BACKEND_URL}/todaystransactions/export/pdf?${query.toString()}`, {
			method: 'GET',
			headers: { authorization: params.token || '' },
		});

		if (!res.ok) throw new Error('Failed to fetch A4 PDF');

		const blob = await res.blob();
		const blobUrl = window.URL.createObjectURL(blob);

		const iframe = document.createElement('iframe');
		iframe.style.position = 'fixed';
		iframe.style.right = '0';
		iframe.style.bottom = '0';
		iframe.style.width = '0';
		iframe.style.height = '0';
		iframe.style.border = '0';
		iframe.src = blobUrl;
		document.body.appendChild(iframe);

		iframe.onload = () => {
			setTimeout(() => {
				try {
					iframe.contentWindow?.focus();
					iframe.contentWindow?.print();
				} catch {
					window.open(blobUrl, '_blank');
				}
			}, 200);
		};
	} catch (err) {
		console.warn('A4 PDF print fallback to window.print():', err);
		window.print();
	}
};

export const downloadA4Pdf = async (params: { dateRange: string; date?: string; outlet?: string; token?: string; filename: string }) => {
	const query = new URLSearchParams({ dateRange: params.dateRange, download: 'true' });
	if (params.date) query.append('date', params.date);
	if (params.outlet && params.outlet !== 'all') query.append('outlet', params.outlet);

	const res = await fetch(`${BACKEND_URL}/todaystransactions/export/pdf?${query.toString()}`, {
		method: 'GET',
		headers: { authorization: params.token || '' },
	});

	if (!res.ok) throw new Error('Failed to download A4 PDF');

	const blob = await res.blob();
	const blobUrl = window.URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = blobUrl;
	link.setAttribute('download', `${params.filename}.pdf`);
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1500);
};
