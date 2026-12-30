// Proxy that avoids CORS. With PUBLIC_MODE=true it only reaches public addresses and does not follow redirects.
import { lookup } from 'node:dns/promises';
import { BlockList } from 'node:net';

const blocked = new BlockList();
for (const [ip, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]] as const) blocked.addSubnet(ip, bits, 'ipv4');
for (const [ip, bits] of [['::', 127], ['64:ff9b::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as const) blocked.addSubnet(ip, bits, 'ipv6');

async function assertPublic(url: string) {
  const u = new URL(url);
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('Only http and https are allowed');
  const found = await lookup(u.hostname.replace(/^\[|\]$/g, ''), { all: true });
  if (found.some(a => blocked.check(a.address, a.family === 6 ? 'ipv6' : 'ipv4'))) throw new Error('Private addresses are blocked on this public server');
}
export async function POST(req: Request) {
  if (!req.headers.get('content-type')?.includes('application/json'))
    return Response.json({ error: 'Invalid request' }, { status: 415 });
  const { url, method, headers, body } = await req.json();
  const start = Date.now();
  try {
    const open = process.env.PUBLIC_MODE === 'true';
    if (open) await assertPublic(url);
    const res = await fetch(url, { method, headers, body: ['GET', 'HEAD'].includes(method) ? undefined : body, cache: 'no-store', redirect: open ? 'manual' : 'follow' });
    const text = await res.text();
    return Response.json({ status: res.status, statusText: res.statusText, headers: Object.fromEntries(res.headers), body: text, time: Date.now() - start, size: new Blob([text]).size });
  } catch (e: any) {
    return Response.json({ error: e.cause?.message ?? e.message }, { status: 502 });
  }
}
