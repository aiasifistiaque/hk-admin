export const exportToWord = (rows: any[], date: string, total: number, filename: string) => {
	const tableRows = rows
		.map(
			(r) =>
				`<tr>
					<td style="border:1px solid #ccc;padding:6px;">${r.slipNo || ''}</td>
					<td style="border:1px solid #ccc;padding:6px;">${r.customerName || ''}</td>
					<td style="border:1px solid #ccc;padding:6px;text-align:right;">${Number(r.amount || 0).toFixed(2)}</td>
				</tr>`
		)
		.join('');

	const content = `
		<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
		<head><meta charset='utf-8'><title>${filename}</title></head>
		<body style="font-family:Arial,sans-serif;margin:20px;">
			<div style="text-align:left;color:#d32f2f;font-weight:bold;font-size:18pt;margin-bottom:8px;">HK LIFESTYLE</div>
			<div style="text-align:center;margin-bottom:18px;">
				<h2 style="margin:4px 0;font-size:14pt;">HK Lifestyle</h2>
				<h3 style="margin:4px 0;font-size:12pt;">Todays Transaction</h3>
				<p style="margin:4px 0;font-weight:bold;font-size:10pt;">Date: ${date}</p>
			</div>
			<h4 style="margin:10px 0;">Sales</h4>
			<table style="width:100%;border-collapse:collapse;" border="1">
				<thead>
					<tr style="background:#f5f5f5;">
						<th style="border:1px solid #ccc;padding:8px;text-align:left;">Slip No</th>
						<th style="border:1px solid #ccc;padding:8px;text-align:left;">Customer Name</th>
						<th style="border:1px solid #ccc;padding:8px;text-align:right;">Amount(৳)</th>
					</tr>
				</thead>
				<tbody>
					${tableRows}
					<tr style="font-weight:bold;">
						<td colspan="2" style="border:1px solid #ccc;padding:8px;text-align:right;">Total(৳)</td>
						<td style="border:1px solid #ccc;padding:8px;text-align:right;">${Number(total).toFixed(2)}</td>
					</tr>
				</tbody>
			</table>
		</body>
		</html>
	`;
	downloadBlob(content, `${filename}.doc`, 'application/msword');
};

export const exportToExcel = (rows: any[], date: string, total: number, filename: string) => {
	const tableRows = rows
		.map(
			(r) =>
				`<tr>
					<td>${r.slipNo || ''}</td>
					<td>${r.customerName || ''}</td>
					<td style="mso-number-format:'\\#\\,\\#\\#0\\.00';">${Number(r.amount || 0).toFixed(2)}</td>
				</tr>`
		)
		.join('');

	const content = `
		<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
		<head><meta charset="utf-8"></head>
		<body>
			<table>
				<tr><th style="font-size:14pt;font-weight:bold;color:#d32f2f;text-align:left;">HK LIFESTYLE</th></tr>
				<tr><th colspan="3" style="font-size:14pt;font-weight:bold;text-align:center;">HK Lifestyle</th></tr>
				<tr><th colspan="3" style="font-size:12pt;text-align:center;">Todays Transaction</th></tr>
				<tr><th colspan="3" style="text-align:center;">Date: ${date}</th></tr>
				<tr></tr>
				<tr><th colspan="3" style="text-align:left;font-weight:bold;">Sales</th></tr>
				<tr style="background:#f0f0f0;">
					<th style="font-weight:bold;text-align:left;">Slip No</th>
					<th style="font-weight:bold;text-align:left;">Customer Name</th>
					<th style="font-weight:bold;text-align:right;">Amount(৳)</th>
				</tr>
				${tableRows}
				<tr style="font-weight:bold;">
					<td colspan="2" style="text-align:right;">Total(৳)</td>
					<td style="text-align:right;">${Number(total).toFixed(2)}</td>
				</tr>
			</table>
		</body>
		</html>
	`;
	downloadBlob(content, `${filename}.xls`, 'application/vnd.ms-excel');
};

const downloadBlob = (content: string, filename: string, type: string) => {
	const blob = new Blob(['\ufeff', content], { type });
	const link = document.createElement('a');
	link.href = URL.createObjectURL(blob);
	link.download = filename;
	link.click();
};
