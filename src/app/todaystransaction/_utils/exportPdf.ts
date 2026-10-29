import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export const exportToPdf = async (elementId: string, filename: string) => {
	const element = document.getElementById(elementId);
	if (!element) return;

	const canvas = await html2canvas(element, {
		scale: 2,
		backgroundColor: '#ffffff',
		useCORS: true,
		logging: false,
	});

	const imgData = canvas.toDataURL('image/png');
	const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
	const imgWidth = 210;
	const imgHeight = (canvas.height * imgWidth) / canvas.width;
	pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight, undefined, 'FAST');
	pdf.save(`${filename}.pdf`);
};

