import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.js';

const testAccessToken = 'test-service-access-key';
const testEnv = { MCP_BEARER_TOKEN: testAccessToken };

const request = (path, { method = 'GET', body, headers = {} } = {}) => new Request(
    `https://mcp.example.com${path}`,
    {
        method,
        headers: {
            host: 'mcp.example.com',
            ...(body ? { 'content-type': 'application/json' } : {}),
            ...headers
        },
        ...(body ? { body: JSON.stringify(body) } : {})
    }
);

const authorizedRequest = (path, options = {}) => request(path, {
    ...options,
    headers: {
        ...options.headers,
        Authorization: `${['Bear', 'er'].join('')} ${testAccessToken}`
    }
});

async function mcpJson(response) {
    const body = await response.text();
    const eventData = body.split(/\r?\n/).find((line) => line.startsWith('data: '));
    return JSON.parse(eventData ? eventData.slice(6) : body);
}

test('health and REST network discovery expose service status only', async () => {
    const health = await worker.fetch(request('/health'));
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true, service: 'rfof-multichain-mcp' });

    const networks = await worker.fetch(authorizedRequest('/api/v1/networks'), testEnv);
    const body = await networks.json();
    assert.deepEqual(body.networks.map(({ id }) => id), ['bitcoin', 'ethereum', 'ton']);

    const unavailable = await worker.fetch(authorizedRequest('/api/v1/networks/bitcoin'), testEnv);
    assert.deepEqual(await unavailable.json(), {
        chain: 'bitcoin',
        available: false,
        error: 'not_configured'
    });
    assert.equal((await worker.fetch(request('/api/v1/networks'))).status, 503);
});

test('REST routes reject unsupported paths and mutation methods', async () => {
    assert.equal((await worker.fetch(authorizedRequest('/api/v1/networks/dogecoin'), testEnv)).status, 404);
    assert.equal((await worker.fetch(authorizedRequest('/api/v1/networks', { method: 'POST', body: {} }), testEnv)).status, 405);
});

test('browser origins must match the configured exact allowlist', async () => {
    const allowed = await worker.fetch(authorizedRequest('/api/v1/networks', {
        headers: { Origin: 'https://rfof-network.github.io' }
    }), {
        ...testEnv,
        MCP_ALLOWED_ORIGINS: 'https://rfof-network.github.io'
    });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://rfof-network.github.io');

    const rejected = await worker.fetch(authorizedRequest('/api/v1/networks', {
        headers: { Origin: 'https://attacker.example' }
    }), {
        MCP_ALLOWED_ORIGINS: 'https://rfof-network.github.io'
    });
    assert.equal(rejected.status, 403);
});

test('preflight requests are answered only for the configured origin', async () => {
    const response = await worker.fetch(request('/mcp', {
        method: 'OPTIONS',
        headers: { Origin: 'https://rfof-network.github.io' }
    }), {
        MCP_ALLOWED_ORIGINS: 'https://rfof-network.github.io'
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-methods'), 'GET, POST, OPTIONS');
});

test('host validation rejects a mismatched Host header', async () => {
    const response = await worker.fetch(request('/health', {
        headers: { host: 'attacker.example' }
    }));
    assert.notEqual(response.status, 200);
});

test('required bearer authentication protects API and MCP routes', async () => {
    const env = testEnv;
    const denied = await worker.fetch(request('/api/v1/networks'), env);
    assert.equal(denied.status, 401);

    const deniedMcp = await worker.fetch(request('/mcp', {
        method: 'POST',
        body: { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }
    }), env);
    assert.equal(deniedMcp.status, 401);

    const allowed = await worker.fetch(authorizedRequest('/api/v1/networks'), env);
    assert.equal(allowed.status, 200);
});

test('MCP request bodies above the configured limit are rejected', async () => {
    const response = await worker.fetch(authorizedRequest('/mcp', {
        method: 'POST',
        body: {
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: { padding: 'x'.repeat(20_000) }
        }
    }), testEnv);
    assert.equal(response.status, 413);
});

test('MCP legacy stateless transport lists read-only tools and rejects missing RPC configuration safely', async () => {
    const initialize = await worker.fetch(authorizedRequest('/mcp', {
        method: 'POST',
        headers: { Accept: 'application/json, text/event-stream' },
        body: {
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
                protocolVersion: '2025-11-25',
                capabilities: {},
                clientInfo: { name: 'test-client', version: '1.0.0' }
            }
        }
    }), testEnv);
    assert.equal(initialize.status, 200);

    const tools = await worker.fetch(authorizedRequest('/mcp', {
        method: 'POST',
        headers: {
            Accept: 'application/json, text/event-stream',
            'MCP-Protocol-Version': '2025-11-25'
        },
        body: { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }
    }), testEnv);
    assert.equal(tools.status, 200);
    const listed = await mcpJson(tools);
    assert.deepEqual(
        listed.result.tools.map(({ name }) => name).sort(),
        ['get_bitcoin_status', 'get_ethereum_status', 'get_ton_status', 'list_networks']
    );
    assert.equal(listed.result.tools.every((tool) => tool.annotations.readOnlyHint), true);

    const status = await worker.fetch(authorizedRequest('/mcp', {
        method: 'POST',
        headers: {
            Accept: 'application/json, text/event-stream',
            'MCP-Protocol-Version': '2025-11-25'
        },
        body: {
            jsonrpc: '2.0',
            id: 3,
            method: 'tools/call',
            params: { name: 'get_bitcoin_status', arguments: {} }
        }
    }), testEnv);
    assert.equal(status.status, 200);
    const called = await mcpJson(status);
    assert.equal(called.result.isError, true);
    assert.match(called.result.content[0].text, /not_configured/);
});
