import { lookup } from 'node:dns/promises'
import { request } from 'node:https'
import { BlockList, isIP } from 'node:net'

// Private/reserved ranges via BlockList. Do not add ::ffff:0.0.0.0/96 — Node
// then treats every IPv4 as denied; mapped addresses are unwrapped below.
const deny = new BlockList()
for (const [n, b] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24],
  ['224.0.0.0', 4], ['240.0.0.0', 4]
]) deny.addSubnet(n, b, 'ipv4')
deny.addAddress('::', 'ipv6')
deny.addAddress('::1', 'ipv6')
for (const [n, b] of [['64:ff9b::', 96], ['2001:db8::', 32], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) {
  deny.addSubnet(n, b, 'ipv6')
}

function embeddedIpv4 (ip) {
  const d = /:ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip)
  if (d) return d[1]
  const h = /:ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(ip)
  if (!h) return null
  const n = ((parseInt(h[1], 16) << 16) + parseInt(h[2], 16)) >>> 0
  return `${n >>> 24}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`
}

function denyErr (message) {
  const error = new Error(message)
  error.code = 'invalid_request'
  return error
}

/** True when address is loopback/private/link-local/ULA/unspecified/mapped-private/reserved. */
export function isDeniedIp (address) {
  const v = isIP(address)
  if (v === 4) return deny.check(address, 'ipv4')
  if (v === 6) {
    if (deny.check(address, 'ipv6')) return true
    const v4 = embeddedIpv4(address)
    return v4 ? deny.check(v4, 'ipv4') : false
  }
  return true
}

/** Resolve hostname (or accept literal); reject if any address is denied. */
export async function publicAddresses (hostname) {
  const addresses = isIP(hostname)
    ? [hostname]
    : (await lookup(hostname, { all: true, verbatim: true })).map((r) => r.address)
  if (!addresses.length || addresses.some(isDeniedIp)) throw denyErr('client_id host is not public')
  return addresses
}

/**
 * HTTPS GET after DNS+IP allowlist. Connects to a vetted address with original
 * Host/SNI (no DNS-rebinding TOCTOU). No redirects; 5s timeout; body size cap.
 */
export async function fetchPublicHttps (urlString, { maxBytes = 65536, timeoutMs = 5000 } = {}) {
  let url
  try { url = new URL(urlString) } catch { throw denyErr('client_id must be a URL') }
  if (url.protocol !== 'https:' || url.username || url.password) throw denyErr('client_id must be an https URL')
  const [address] = await publicAddresses(url.hostname)
  return new Promise((resolve, reject) => {
    const fail = (msg) => reject(denyErr(msg))
    const req = request({
      host: address,
      port: url.port || 443,
      servername: isIP(url.hostname) ? undefined : url.hostname,
      path: `${url.pathname}${url.search}`,
      method: 'GET',
      headers: { host: url.host, accept: 'application/json' },
      timeout: timeoutMs
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400) { res.resume(); return fail('Client metadata redirects are not allowed') }
      if (res.statusCode < 200 || res.statusCode >= 300) { res.resume(); return fail('Client metadata was not available') }
      const chunks = []
      let size = 0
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
