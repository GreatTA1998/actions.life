export function load ({ setHeaders }) {
  setHeaders({
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "frame-ancestors 'none'"
  })
}
