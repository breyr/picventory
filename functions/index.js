import { Readable } from 'node:stream';
import { onRequest } from 'firebase-functions/v2/https';

process.env.PROTOCOL_HEADER ??= 'x-forwarded-proto';
process.env.HOST_HEADER ??= 'x-fh-requested-host';

const { handler } = await import('./build/handler.js');

export const ssrpicventory = onRequest({ region: 'us-east1' }, (req, res) => {
	if (req.rawBody && req.readableEnded) {
		const stream = Readable.from(req.rawBody);
		const proxiedReq = Object.assign(stream, {
			headers: req.headers,
			method: req.method,
			url: req.url,
			originalUrl: req.originalUrl,
			socket: req.socket,
			httpVersion: req.httpVersion,
			httpVersionMajor: req.httpVersionMajor,
			httpVersionMinor: req.httpVersionMinor,
		});
		return handler(proxiedReq, res);
	}
	return handler(req, res);
});
