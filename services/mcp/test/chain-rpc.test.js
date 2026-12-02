import assert from 'node:assert/strict';
import test from 'node:test';
import { getNetworkStatus, listNetworks } from '../src/chain-rpc.js';

const jsonResponse = (value, status = 200) => new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json' }
});

test('network list only reports fixed supported chains and configured endpoints', () => {
    assert.deepEqual(listNetworks({ BITCOIN_RPC_URL: 'https://btc.example/rpc' }), [
        { id: 'bitcoin', name: 'Bitcoin', configured: true },
        { id: 'ethereum', name: 'Ethereum', configured: false },
        { id: 'ton', name: 'TON', configured: true }
    ]);
});

test('Bitcoin status calls only getblockchaininfo and keeps credentials out of results', async () => {
    let request;
    const status = await getNetworkStatus('bitcoin', {
        BITCOIN_RPC_URL: 'https://btc.example/rpc',
        BITCOIN_RPC_USERNAME: 'node-user',
        BITCOIN_RPC_PASSWORD: 'node-password'
    }, async (url, init) => {
        request = { url, init };
        return jsonResponse({
            result: { chain: 'main', blocks: 840_000, headers: 840_001, initialblockdownload: false },
            error: null
        });
    });

    assert.equal(status.available, true);
    assert.equal(status.blockHeight, 840_000);
    assert.equal(request.url.hostname, 'btc.example');
    assert.equal(JSON.parse(request.init.body).method, 'getblockchaininfo');
    assert.equal(request.init.redirect, 'error');
    assert.equal(request.init.headers.authorization, `Basic ${btoa('node-user:node-password')}`);
    assert.equal(JSON.stringify(status).includes('node-password'), false);
});

test('Ethereum status reads chain ID, block height, and sync state from configured RPC', async () => {
    const methods = [];
    const status = await getNetworkStatus('ethereum', {
        ETHEREUM_RPC_URL: 'https://eth.example/rpc'
    }, async (_url, init) => {
        const method = JSON.parse(init.body).method;
        methods.push(method);
        const result = {
            eth_chainId: '0x1',
            eth_blockNumber: '0x20000000000001',
            eth_syncing: false
        }[method];
        return jsonResponse({ jsonrpc: '2.0', id: method, result });
    });

    assert.deepEqual(methods.sort(), ['eth_blockNumber', 'eth_chainId', 'eth_syncing']);
    assert.deepEqual(status, {
        chain: 'ethereum',
        networkId: '0x1',
        available: true,
        blockHeight: '9007199254740993',
        syncing: false
    });
});

test('TON status uses the configured Toncenter API key header', async () => {
    let request;
    const status = await getNetworkStatus('ton', {
        TONCENTER_API_KEY: 'test-ton-key'
    }, async (url, init) => {
        request = { url, init };
        return jsonResponse({ last: { workchain: -1, seqno: 42 } });
    });

    assert.equal(request.url.hostname, 'toncenter.com');
    assert.equal(request.init.headers['X-API-Key'], 'test-ton-key');
    assert.deepEqual(status, {
        chain: 'ton',
        network: 'mainnet',
        available: true,
        blockHeight: 42
    });
});

test('unconfigured or unsafe RPC endpoints fail closed without contacting them', async () => {
    let calls = 0;
    const fetchImpl = async () => {
        calls += 1;
        return jsonResponse({});
    };

    assert.deepEqual(await getNetworkStatus('bitcoin', {}, fetchImpl), {
        chain: 'bitcoin',
        available: false,
        error: 'not_configured'
    });
    assert.deepEqual(await getNetworkStatus('ethereum', {
        ETHEREUM_RPC_URL: 'http://127.0.0.1:8545'
    }, fetchImpl), {
        chain: 'ethereum',
        available: false,
        error: 'invalid_configuration'
    });
    assert.deepEqual(await getNetworkStatus('ton', {
        TONCENTER_API_URL: 'https://localhost/api'
    }, fetchImpl), {
        chain: 'ton',
        available: false,
        error: 'invalid_configuration'
    });
    assert.equal(calls, 0);
});

test('incomplete Basic-auth configuration is rejected without disclosing secrets', async () => {
    const status = await getNetworkStatus('bitcoin', {
        BITCOIN_RPC_URL: 'https://btc.example/rpc',
        BITCOIN_RPC_USERNAME: 'node-user',
        BITCOIN_RPC_PASSWORD: ''
    }, async () => {
        assert.fail('invalid credentials must not reach the provider');
    });

    assert.deepEqual(status, {
        chain: 'bitcoin',
        available: false,
        error: 'invalid_configuration'
    });
});

test('provider errors and malformed responses return sanitized status errors', async () => {
    const unavailable = await getNetworkStatus('bitcoin', {
        BITCOIN_RPC_URL: 'https://btc.example/rpc'
    }, async () => jsonResponse({ error: { message: 'private endpoint details' } }, 500));
    const malformed = await getNetworkStatus('ton', {}, async () => jsonResponse({ last: {} }));

    assert.equal(unavailable.error, 'provider_unavailable');
    assert.equal(JSON.stringify(unavailable).includes('private endpoint details'), false);
    assert.equal(malformed.error, 'invalid_response');
});

test('unsupported networks are rejected', async () => {
    assert.deepEqual(await getNetworkStatus('solana', {}), {
        chain: 'solana',
        available: false,
        error: 'unsupported_network'
    });
});
