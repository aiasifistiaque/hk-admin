import { apiUrl } from '../config/lib/constants/panel';
import { TOKEN_NAME } from '../config/lib/constants/constants';

/**
 * Downloads a file the backend writes (Excel or PDF), never one the browser builds or prints. The route needs the
 * sign-in header, so the file is fetched with it and saved from a blob address; the file's name is the server's
 * (Content-Disposition). Throws with the server's message when it can't be made.
 */
export type ExportFormat = 'xlsx' | 'pdf';

export const downloadExport = async (path: string, params: Record<string, string | undefined>, fallbackName: string): Promise<void> => {
	const q = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
	const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_NAME) : '';
	const res = await fetch(apiUrl(`${path}?${q}`), { headers: token ? { authorization: token } : {} });
	if (!res.ok) {
		let message = `The file could not be made (${res.status}).`;
		try {
			message = (await res.json())?.message || message;
		} catch {}
		throw new Error(message);
	}
	const name = /filename="?([^";]+)"?/i.exec(res.headers.get('content-disposition') || '')?.[1] || fallbackName;
	const url = URL.createObjectURL(await res.blob());
	const a = document.createElement('a');
	a.href = url;
	a.download = name;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 10000);
};
