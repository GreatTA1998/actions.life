import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isDeniedIp, publicAddresses } from './public-https.js'

describe('isDeniedIp', () => {
  for (const ip of [
    '127.0.0.1', '0.0.0.0', '10.1.2.3', '172.16.0.1', '172.31.255.255',
    '192.168.1.1', '169.254.1.1', '100.64.0.1',
    '::1', '::', 'fc00::1', 'fd12:3456::1', 'fe80::1',
    '::ffff:10.0.0.1', '::ffff:a00:1', '::ffff:127.0.0.1', '0:0:0:0:0:ffff:10.0.0.1'
  ]) {
    it(`denies ${ip}`, () => assert.equal(isDeniedIp(ip), true))
  }

  for (const ip of ['8.8.8.8', '1.1.1.1', '2001:4860:4860::8888']) {
    it(`allows ${ip}`, () => assert.equal(isDeniedIp(ip), false))
  }
})

describe('publicAddresses', () => {
  it('rejects RFC1918 literal', async () => {
    await assert.rejects(() => publicAddresses('172.16.9.9'), /not public/)
  })
  it('rejects IPv6 loopback literal', async () => {
    await assert.rejects(() => publicAddresses('::1'), /not public/)
  })
  it('rejects IPv4-mapped private literal', async () => {
    await assert.rejects(() => publicAddresses('::ffff:10.0.0.1'), /not public/)
  })
  it('rejects hostname that resolves to loopback', async () => {
    await assert.rejects(() => publicAddresses('localhost'), /not public/)
  })
  it('allows a public DNS name', async () => {
    const addrs = await publicAddresses('example.com')
    assert.ok(addrs.length)
    assert.ok(addrs.every((a) => !isDeniedIp(a)))
  })
})
