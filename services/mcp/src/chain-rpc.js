const NETWORKS = Object.freeze({
    bitcoin: { label: 'Bitcoin', rpcUrlKey: 'BITCOIN_RPC_URL' },
    ethereum: { label: 'Ethereum', rpcUrlKey: 'ETHEREUM_RPC_URL' },
    ton: { label: 'TON', rpcUrlKey: 'TONCENTER_API_URL' }
});

const MAX_RESPONSE_BYTES = 32_768;
const RPC_TIMEOUT_MS = 8_000;
const DEFAULT_TONCENTER_URL = 'https://toncenter.com/api/v3/masterchainInfo';

class RpcError extends Error {
    constructor(code) {
        super(code);
        this.code = code;
    }
}

function isIpv4Address(hostname) {
    const parts = hostname.split('.').map(Number);
    return parts.length === 4
        && parts.every((part) => Number.isInteger(part) && part >= 0 && part <= 255);
}

function configuredUrl(value, defaultValue = '') {
    const raw = String(value || defaultValue).trim();
    if (!raw) {
        throw new RpcError('not_configured');
    }

    let url;
    try {
        url = new URL(raw);
    } catch {
        throw new RpcError('invalid_configuration');
    }

    const hostname = url.hostname.toLowerCase();
    if (
        url.protocol !== 'https:'
        || url.username
        || url.password
        || url.hash
        || hostname === 'localhost'
        || hostname.endsWith('.localhost')
        || hostname.endsWith('.local')
        || hostname.startsWith('[')
        || hostname.includes(':')
        || isIpv4Address(hostname)
    ) {
        throw new RpcError('invalid_configuration');
    }
    return url;
}

async function readJson(response) {
    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > MAX_RESPONSE_BYTES) {
        throw new RpcError('invalid_response');
    }
    if (!response.body) {
        throw new RpcError('invalid_response');
    }

    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done) {
            break;
        }
        total += value.byteLength;
        if (total > MAX_RESPONSE_BYTES) {
            await reader.cancel();
            throw new RpcError('invalid_response');
        }
        chunks.push(value);
    }

    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
    }

    try {
        return JSON.parse(new TextDecoder().decode(bytes));
    } catch {
        throw new RpcError('invalid_response');
    }
}

async function requestJson(fetchImpl, url, init) {
    let response;
    try {
        response = await fetchImpl(url, {
            ...init,
            redirect: 'error',
            signal: AbortSignal.timeout(RPC_TIMEOUT_MS)
        });
    } catch {
        throw new RpcError('provider_unavailable');
    }
    if (!response.ok) {
        throw new RpcError('provider_unavailable');
    }
    return readJson(response);
}

function basicAuthorization(env) {
    const username = String(env.BITCOIN_RPC_USERNAME || '');
    const password = String(env.BITCOIN_RPC_PASSWORD || '');
    if (Boolean(username) !== Boolean(password)) {
        throw new RpcError('invalid_configuration');
    }
    if (!username) {
        return {};
    }
    const bytes = new TextEncoder().encode(`${username}:${password}`);
    const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
    return { authorization: `Basic ${btoa(binary)}` };
}

async function bitcoinStatus(env, fetchImpl) {
    const url = configuredUrl(env.BITCOIN_RPC_URL);
    const result = await requestJson(fetchImpl, url, {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'content-type': 'application/json',
            ...basicAuthorization(env)
        },
        body: JSON.stringify({ jsonrpc: '1.0', id: 'rfof-status', method: 'getblockchaininfo', params: [] })
    });
    const info = result?.result;
    if (!info || typeof info.chain !== 'string' || !Number.isSafeInteger(info.blocks) || info.blocks < 0) {
        throw new RpcError('invalid_response');
    }
    return {
        chain: 'bitcoin',
        network: info.chain,
        available: true,
        blockHeight: info.blocks,
        headers: Number.isSafeInteger(info.headers) ? info.headers : null,
        initialBlockDownload: typeof info.initialblockdownload === 'boolean' ? info.initialblockdownload : null
    };
}

async function ethereumStatus(env, fetchImpl) {
    const url = configuredUrl(env.ETHEREUM_RPC_URL);
    const headers = { accept: 'application/json', 'content-type': 'application/json' };
    const call = (id, method) => requestJson(fetchImpl, url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ jsonrpc: '2.0', id, method, params: [] })
    });
    const [chain, block, sync] = await Promise.all([
        call('chain-id', 'eth_chainId'),
        call('block-number', 'eth_blockNumber'),
        call('sync-status', 'eth_syncing')
    ]);
    if (
        typeof chain?.result !== 'string' || !/^0x[0-9a-f]+$/i.test(chain.result)
        || typeof block?.result !== 'string' || !/^0x[0-9a-f]+$/i.test(block.result)
        || !(sync?.result === false || (sync?.result && typeof sync.result === 'object'))
    ) {
        throw new RpcError('invalid_response');
    }
    return {
        chain: 'ethereum',
        networkId: chain.result,
        available: true,
        blockHeight: BigInt(block.result).toString(),
        syncing: sync.result !== false
    };
}

async function tonStatus(env, fetchImpl) {
    const url = configuredUrl(env.TONCENTER_API_URL, DEFAULT_TONCENTER_URL);
    const headers = { accept: 'application/json' };
    if (env.TONCENTER_API_KEY) {
        headers['X-API-Key'] = String(env.TONCENTER_API_KEY);
    }
    const info = await requestJson(fetchImpl, url, { method: 'GET', headers });
    const seqno = info?.last?.seqno;
    if (!Number.isSafeInteger(seqno) || seqno < 0) {
        throw new RpcError('invalid_response');
    }
    return {
        chain: 'ton',
        network: 'mainnet',
        available: true,
        blockHeight: seqno
    };
}

const STATUS_READERS = Object.freeze({
    bitcoin: bitcoinStatus,
    ethereum: ethereumStatus,
    ton: tonStatus
});

export function listNetworks(env = {}) {
    return Object.entries(NETWORKS).map(([id, network]) => ({
        id,
        name: network.label,
        configured: id === 'ton' || Boolean(String(env[network.rpcUrlKey] || '').trim())
    }));
}

export async function getNetworkStatus(chain, env = {}, fetchImpl = fetch) {
    const reader = STATUS_READERS[chain];
    if (!reader) {
        return { chain, available: false, error: 'unsupported_network' };
    }
    try {
        return await reader(env, fetchImpl);
    } catch (error) {
        const code = error instanceof RpcError ? error.code : 'provider_unavailable';
        return { chain, available: false, error: code };
    }
}

export const supportedNetworks = Object.freeze(Object.keys(NETWORKS));
