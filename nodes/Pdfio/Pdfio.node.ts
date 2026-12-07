import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import type { IDataObject, IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from 'n8n-workflow';

export class Pdfio implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'pdfio',
		name: 'pdfio',
		icon: 'file:pdfio.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["source"]}} to PDF',
		description: 'Convert HTML or a URL to a PDF',
		defaults: { name: 'pdfio' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [{ name: 'pdfioApi', required: true }],
		properties: [
			{
				displayName: 'Source',
				name: 'source',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'HTML', value: 'html' },
					{ name: 'URL', value: 'url' },
				],
				default: 'html',
			},
			{
				displayName: 'HTML',
				name: 'html',
				type: 'string',
				typeOptions: { rows: 8 },
				default: '',
				required: true,
				displayOptions: { show: { source: ['html'] } },
				description: 'HTML to render',
			},
			{
				displayName: 'URL',
				name: 'url',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { source: ['url'] } },
				description: 'Public URL to render',
			},
			{
				displayName: 'Binary Property',
				name: 'binaryPropertyName',
				type: 'string',
				default: 'data',
				description: 'Name of the output binary property that will hold the PDF',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{ displayName: 'Filename', name: 'filename', type: 'string', default: 'document.pdf' },
					{ displayName: 'Footer HTML', name: 'footer_html', type: 'string', default: '' },
					{ displayName: 'Format', name: 'format', type: 'string', default: 'A4', description: 'A4, Letter, ...' },
					{ displayName: 'Header HTML', name: 'header_html', type: 'string', default: '' },
					{ displayName: 'Landscape', name: 'landscape', type: 'boolean', default: false },
					{ displayName: 'Print Background', name: 'print_background', type: 'boolean', default: true },
					{ displayName: 'Wait For', name: 'wait_for', type: 'string', default: '', description: 'load, networkidle, selector:#id or ms:N' },
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];
		const credentials = await this.getCredentials('pdfioApi');
		const baseUrl = String(credentials.baseUrl || 'https://api.pdfio.dev').replace(/\/+$/, '');

		for (let i = 0; i < items.length; i++) {
			try {
				const source = this.getNodeParameter('source', i) as 'html' | 'url';
				const options = this.getNodeParameter('options', i, {}) as IDataObject;
				const body: IDataObject = { [source]: this.getNodeParameter(source, i) as string };
				for (const [k, v] of Object.entries(options)) {
					if (k !== 'filename' && v !== '' && v !== undefined) body[k] = v;
				}
				if (options.filename) body.filename = options.filename;

				const data = (await this.helpers.httpRequestWithAuthentication.call(this, 'pdfioApi', {
					method: 'POST',
					url: `${baseUrl}/v1/pdf`,
					body,
					json: true,
					encoding: 'arraybuffer',
					returnFullResponse: false,
				})) as ArrayBuffer;

				const filename = (options.filename as string) || 'document.pdf';
				const binaryPropertyName = this.getNodeParameter('binaryPropertyName', i) as string;
				const binary = await this.helpers.prepareBinaryData(Buffer.from(data), filename, 'application/pdf');
				out.push({ json: { filename, size: Buffer.byteLength(Buffer.from(data)) }, binary: { [binaryPropertyName]: binary }, pairedItem: { item: i } });
			} catch (error) {
				if (this.continueOnFail()) {
					out.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}
		return [out];
	}
}
