import { createMcpHandler, hostHeaderValidationResponse, McpServer } from '@modelcontextprotocol/server';
import { getNetworkStatus, listNetworks, supportedNetworks } from './chain-rpc.js';

const SERVICE_NAME = 'rfof-multichain-mcp';
const SERVICE_VERSION = '1.0.0';
const ALLOWED_METHODS = 'GET, POST, OPTIONS';
const ALLOWED_HEADERS = 'authorization, content-type, mcp-protocol-version, mcp-session-id, last-event-id';

function splitList(value) {
    return String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
}

function sameSecret(actual, expected) {
    const left = new TextEncoder().encode(actual);
    const right = new TextEncoder().encode(expected);
    let difference = left.length ^ right.length;
    for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
        difference |= (left[index] || 0) ^ (right[index] || 0);
    }
    return difference === 0;
}

function commonHeaders(origin = '') {
    const headers = new Headers({
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer'
    });
    if (origin) {
        headers.set('Access-Control-Allow-Origin', origin);
        headers.set('Access-Control-Allow-Methods', ALLOWED_METHODS);
        headers.set('Access-Control-Allow-Headers', ALLOWED_HEADERS);
        headers.set('Access-Control-Max-Age', '600');
        headers.set('Vary', 'Origin');
    }
    return headers;
}

function jsonResponse(status, body, origin = '') {
    const headers = commonHeaders(origin);
    headers.set('Content-Type', 'application/json; charset=utf-8');
    return new Response(JSON.stringify(body), { status, headers });
}

function originForRequest(request, env) {
    const origin = request.headers.get('Origin');
    if (!origin) {
        return '';
    }
    return splitList(env.MCP_ALLOWED_ORIGINS).includes(origin) ? origin : null;
}

function unauthorized(request, env, origin) {
    const expected = String(env.MCP_BEARER_TOKEN || '');
    if (!expected) {
        return jsonResponse(503, { error: 'access_control_not_configured' }, origin);
    }
    const authorization = request.headers.get('Authorization') || '';
    const bearerPrefix = 'Bearer ';
    const actual = authorization.startsWith(bearerPrefix) ? authorization.slice(bearerPrefix.length) : '';
    if (actual && sameSecret(actual, expected)) {
        return null;
    }
    return jsonResponse(401, { error: 'unauthorized' }, origin);
}

function createServer(env) {
    const server = new McpServer({ name: SERVICE_NAME, version: SERVICE_VERSION });
    const annotations = {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true
    };

    server.registerTool(
        'list_networks',
        {
            title: 'List supported networks',
            description: 'List the fixed, read-only blockchain status providers supported by this service.',
            annotations
        },
        async () => {
            const networks = listNetworks(env);
            return {
                content: [{ type: 'text', text: JSON.stringify(networks) }],
                structuredContent: { networks }
            };
        }
    );

    for (const chain of supportedNetworks) {
        server.registerTool(
            `get_${chain}_status`,
            {
                title: `Get ${chain} status`,
                description: `Read the latest ${chain} network status from the operator-configured RPC provider.`,
                annotations
            },
            async () => {
                const status = await getNetworkStatus(chain, env);
                return {
                    content: [{ type: 'text', text: JSON.stringify(status) }],
                    structuredContent: status,
                    isError: !status.available
                };
            }
        );
    }
    return server;
}

const mcpHandlerOptions = Object.freeze({
    legacy: 'stateless',
    maxRequestBodySize: 16_384
});

async function handleMcp(request, env) {
    if (request.method !== 'POST') {
        return jsonResponse(405, { error: 'method_not_allowed' });
    }
    const handler = createMcpHandler(() => createServer(env), mcpHandlerOptions);
    return handler.fetch(request);
}

async function handleRest(request, env, pathname, origin) {
    if (request.method !== 'GET') {
        return jsonResponse(405, { error: 'method_not_allowed' }, origin);
    }
    if (pathname === '/api/v1/networks') {
        return jsonResponse(200, { networks: listNetworks(env) }, origin);
    }

    const match = /^\/api\/v1\/networks\/([a-z]+)$/.exec(pathname);
    if (!match || !supportedNetworks.includes(match[1])) {
        return jsonResponse(404, { error: 'not_found' }, origin);
    }
    return jsonResponse(200, await getNetworkStatus(match[1], env), origin);
}

export default {
    async fetch(request, env = {}) {
        const url = new URL(request.url);
        const origin = originForRequest(request, env);
        if (origin === null) {
            return jsonResponse(403, { error: 'origin_not_allowed' });
        }

        const allowedHostnames = splitList(env.MCP_ALLOWED_HOSTNAMES);
        const hostError = hostHeaderValidationResponse(
            request,
            allowedHostnames.length ? allowedHostnames : [url.hostname]
        );
        if (hostError) {
            return hostError;
        }

        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: commonHeaders(origin) });
        }
        if (url.pathname === '/health' && request.method === 'GET') {
            return jsonResponse(200, { ok: true, service: SERVICE_NAME }, origin);
        }

        const authError = unauthorized(request, env, origin);
        if (authError) {
            return authError;
        }

        if (url.pathname === '/mcp') {
            const response = await handleMcp(request, env);
            const headers = new Headers(response.headers);
            for (const [name, value] of commonHeaders(origin)) {
                headers.set(name, value);
            }
            return new Response(response.body, { status: response.status, headers });
        }
        if (url.pathname === '/api/v1/networks' || url.pathname.startsWith('/api/v1/networks/')) {
            return handleRest(request, env, url.pathname, origin);
        }
        return jsonResponse(404, { error: 'not_found' }, origin);
    }
};
