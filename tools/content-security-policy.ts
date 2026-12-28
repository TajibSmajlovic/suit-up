import { createHash } from 'node:crypto'

import type { Plugin } from 'vite'

/**
 * What the browser may load and run, in the production build. A picture, a package or an answer of an AI
 * can hold anything, and none of it can run here. See docs/engineering/data-safety.md.
 */
export function contentSecurityPolicy(): Plugin {
  return {
    name: 'suitup:content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      // The styles have to be in their last form, because the policy names them by their hash.
      order: 'post',
      handler: (html) => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: createPolicy(html) },
          injectTo: 'head-prepend',
        },
      ],
    },
  }
}

function createPolicy(html: string): string {
  const styles = Array.from(html.matchAll(/<style[^>]*>([^]*?)<\/style>/g), ([, style = '']) => {
    return `'sha256-${createHash('sha256').update(style).digest('base64')}'`
  })

  return Object.entries({
    'default-src': "'none'",
    'script-src': "'self'",
    'style-src': ["'self'", ...styles].join(' '),
    // The pictures of the clothes are blobs from the database.
    'img-src': "'self' blob:",
    'font-src': "'self'",
    // The forecast, and the search for the place of a wardrobe: src/data/open-meteo.ts.
    'connect-src': "'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com",
    'manifest-src': "'self'",
    'worker-src': "'self'",
    'base-uri': "'none'",
    'form-action': "'none'",
  })
    .map(([directive, sources]) => `${directive} ${sources}`)
    .join('; ')
}
