import { describe, expect, it, vi } from 'vitest';
import { Pdfio } from '../nodes/Pdfio/Pdfio.node';
import { PdfioApi } from '../credentials/PdfioApi.credentials';

function ctx(params: Record<string, unknown>, opts: { continueOnFail?: boolean; fail?: boolean } = {}) {
	const request = vi.fn(async () => {
		if (opts.fail) throw new Error('boom');
		return new Uint8Array([37, 80, 68, 70]).buffer;
	});
	const prepareBinaryData = vi.fn(async (buf: Buffer, name: string, mime: string) => ({ data: buf.toString('base64'), fileName: name, mimeType: mime }));
	const self = {
		getInputData: () => [{ json: {} }],
		getCredentials: async () => ({ apiKey: 'k_test', baseUrl: 'http://mock/' }),
		getNodeParameter: (n: string, _i: number, d?: unknown) => (n in params ? params[n] : d),
		continueOnFail: () => !!opts.continueOnFail,
		getNode: () => ({ name: 'pdfio' }),
		helpers: { httpRequestWithAuthentication: request, prepareBinaryData },
	};
	return { self, request };
}

describe('Pdfio node', () => {
	it('declares credentials and metadata', () => {
		const n = new Pdfio();
		expect(n.description.credentials?.[0].name).toBe('pdfioApi');
		expect(new PdfioApi().name).toBe('pdfioApi');
	});

	it('renders html to a binary PDF', async () => {
		const { self, request } = ctx({ source: 'html', html: '<p>x</p>', binaryPropertyName: 'data', options: { format: 'A4', filename: 'a.pdf', landscape: false } });
		const [out] = await new Pdfio().execute.call(self as never);
		expect(out[0].binary?.data).toMatchObject({ mimeType: 'application/pdf', fileName: 'a.pdf' });
		const call = (request.mock.calls[0] as unknown as unknown[])[1] as { url: string; body: Record<string, unknown>; encoding: string };
		expect(call.url).toBe('http://mock/v1/pdf');
		expect(call.encoding).toBe('arraybuffer');
		expect(call.body).toEqual({ html: '<p>x</p>', format: 'A4', landscape: false, filename: 'a.pdf' });
	});

	it('sends url source', async () => {
		const { self, request } = ctx({ source: 'url', url: 'https://e.com', binaryPropertyName: 'pdf', options: {} });
		const [out] = await new Pdfio().execute.call(self as never);
		expect(out[0].binary?.pdf).toBeDefined();
		expect(((request.mock.calls[0] as unknown as unknown[])[1] as { body: unknown }).body).toEqual({ url: 'https://e.com' });
	});

	it('throws on failure, or returns error item with continueOnFail', async () => {
		const p = { source: 'html', html: 'x', binaryPropertyName: 'data', options: {} };
		await expect(new Pdfio().execute.call(ctx(p, { fail: true }).self as never)).rejects.toThrow();
		const [out] = await new Pdfio().execute.call(ctx(p, { fail: true, continueOnFail: true }).self as never);
		expect(out[0].json.error).toBe('boom');
	});
});
