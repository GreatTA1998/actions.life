import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isDeniedIp, fetchPublicHttps } from '../src/lib/features/agent-mcp/public-https.ts'

describe('SSRF deny list', () => {
  it('denies RFC1918, loopback, ULA, link-local, and IPv4-mapped private', () => {
    for (const ip of ['172.16.9.9', '10.0.0.1', '192.168.1.1', '127.0.0.1', '::1', 'fc00::1', 'fe80::1', '::ffff:10.0.0.1', '::ffff:a00:1']) {
      assert.equal(isDeniedIp(ip), true, ip)
    }
    assert.equal(isDeniedIp('8.8.8.8'), false)
  })

  it('rejects localhost and private literals before fetch', async () => {
    await assert.rejects(() => fetchPublicHttps('https://172.16.9.9/x'), /not public/)
    await assert.rejects(() => fetchPublicHttps('https://[::1]/x'), /not public/)
    await assert.rejects(() => fetchPublicHttps('https://[::ffff:10.0.0.1]/x'), /not public/)
    await assert.rejects(() => fetchPublicHttps('https://localhost/x'), /not public/)
  })
})
