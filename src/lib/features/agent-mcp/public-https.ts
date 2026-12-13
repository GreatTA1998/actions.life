import { lookup } from 'node:dns/promises'
import { request } from 'node:https'
import { BlockList, isIP } from 'node:net'

export class PublicHttpsError extends Error {
  code = 'invalid_request' as const
}

// Skip ::ffff:0.0.0.0/96 in BlockList (Node would deny all IPv4); unwrap mapped IPs below.
const deny = new BlockList()
const privateV4: [string, number][] = [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16]]
for (const [network, prefixBits] of privateV4) {
  deny.addSubnet(network, prefixBits, 'ipv4')
}
deny.addAddress('::', 'ipv6'); deny.addAddress('::1', 'ipv6')
deny.addSubnet('fc00::', 7, 'ipv6'); deny.addSubnet('fe80::', 10, 'ipv6')

function embeddedIpv4 (ip: string) {
  const dotted = /:ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip)
  if (dotted) return dotted[1]
  const hex = /:ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(ip)
  if (!hex) return null
  const value = ((parseInt(hex[1], 16) << 16) + parseInt(hex[2], 16)) >>> 0
  return `${value >>> 24}.${(value >>> 16) & 255}.${(value >>> 8) & 255}.${value & 255}`
}

export function isDeniedIp (ip: string) {
  const version = isIP(ip)
  if (version === 4) return deny.check(ip, 'ipv4')
  if (version !== 6) return true
  if (deny.check(ip, 'ipv6')) return true
  const v4 = embeddedIpv4(ip)
  return !!v4 && deny.check(v4, 'ipv4')
}

const err = (message: string) => new PublicHttpsError(message)

async function vettedAddress (hostname: string) {
  // Node URL.hostname keeps brackets on IPv6 literals.
  const host = hostname.startsWith('[') ? hostname.slice(1, -1) : hostname
  const addrs = isIP(host) ? [host] : (await lookup(host, { all: true, verbatim: true })).map((entry) => entry.address)
  if (!addrs.length || addrs.some(isDeniedIp)) throw err('client_id host is not public')
  return { host, address: addrs[0] }
}

/** HTTPS GET pinned to a DNS-vetted public address (no redirect; 5s; 64KB cap). */
export async function fetchPublicHttps (urlString: string, { maxBytes = 65536 }: { maxBytes?: number } = {}): Promise<Buffer> {
  let url
  try { url = new URL(urlString) } catch { throw err('client_id must be a URL') }
  if (url.protocol !== 'https:' || url.username || url.password) throw err('client_id must be an https URL')
  const { host, address } = await vettedAddress(url.hostname)
  return new Promise<Buffer>((resolve, reject) => {
    const fail = (message: string) => reject(err(message))
    const req = request({
      host: address, port: url.port || 443,
      servername: isIP(host) ? undefined : host,
      path: `${url.pathname}${url.search}`,
      headers: { host: url.host, accept: 'application/json' },
      timeout: 5000
    }, (res) => {
      if (res.statusCode !== undefined && (res.statusCode < 200 || res.statusCode >= 300)) { res.resume(); return fail('Client metadata was not available') }
      const chunks: Buffer[] = []; let size = 0
      res.on('data', (chunk) => {
        size += chunk.length
        if (size > maxBytes) { req.destroy(); return fail('Client metadata is too large') }
        chunks.push(chunk)
      })
      res.on('end', () => resolve(Buffer.concat(chunks)))
      res.on('error', reject)
    })
    req.on('timeout', () => { req.destroy(); fail('Client metadata timed out') })
    req.on('error', reject)
    req.end()
  })
}
