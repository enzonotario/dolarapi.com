---
layout: home
title: 'API para obtener el precio del Dólar y Monedas en Argentina, Chile , Venezuela y Uruguay'
description: 'API para Dólar Oficial, Dólar Blue, Dólar Bolsa, Dólar CCL, Dólar Mayorista, Dólar Paralelo'
aside: false
outline: false

head:
  - ['link', { rel: 'canonical', href: 'https://dolarapi.com/' }]
  - [
    'meta',
    {
      name: 'description',
      content: 'API para Dólar Oficial, Dólar Blue, Dólar Bolsa, Dólar CCL, Dólar Mayorista, Dólar Paralelo',
    },
  ]
  - [
    'meta',
    {
      name: 'keywords',
      content: 'dolar, dolar oficial, dolar blue, dolar bolsa, dolar ccl, dolar mayorista, dolar api, dolar api argentina',
    },
  ]
  - [
    'meta',
    {
      property: 'og:image',
      content: 'https://dolarapi.com/docs/assets/og.png',
    },
  ]
  - [
    'meta',
    {
      property: 'og:title',
      content: 'API para obtener el precio del Dólar y Monedas en Argentina, Chile , Venezuela y Uruguay',
    },
  ]
  - [
    'meta',
    {
      property: 'og:description',
      content: 'API para Dólar Oficial, Dólar Blue, Dólar Bolsa, Dólar CCL, Dólar Mayorista, Dólar Paralelo',
    },
  ]
  - ['meta', { property: 'og:url', content: 'https://dolarapi.com' }]
  - ['meta', { property: 'og:site_name', content: 'DolarApi.com' }]
  - ['meta', { property: 'og:type', content: 'website' }]
  - ['meta', { property: 'og:locale', content: 'es_AR' }]
  - ['meta', { property: 'twitter:card', content: 'summary_large_image' }]
  - ['meta', { property: 'twitter:description', content: 'API para Dólar Oficial, Dólar Blue, Dólar Bolsa, Dólar CCL, Dólar Mayorista, Dólar Paralelo' }]
  - ['meta', { property: 'twitter:title', content: 'API para obtener el precio del Dólar y Monedas en Argentina, Chile , Venezuela y Uruguay' }]
  - ['meta', { property: 'twitter:site', content: '@dolarapi' }]
  - ['meta', { property: 'twitter:creator', content: '@enzonotario_' }]
  - ['meta', { property: 'twitter:image', content: 'https://dolarapi.com/docs/assets/og.png' }]
  - ['meta', { property: 'twitter:url', content: 'https://dolarapi.com' }]
  - [
      'script',
      { type: 'application/ld+json' },
      '{"@context":"https://schema.org","@type":"SoftwareApplication","name":"DolarApi.com","applicationCategory":"FinanceApplication","operatingSystem":"Any","description":"API pública y gratuita de cotizaciones de dólar y monedas en América Latina. JSON estático por región, sin autenticación.","url":"https://dolarapi.com","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"author":{"@type":"Person","name":"Enzo Notario","url":"https://enzonotario.me"},"sameAs":["https://github.com/enzonotario/dolarapi.com","https://twitter.com/dolarapi","https://twitter.com/enzonotario_"]}',
    ]
  - [
      'script',
      { type: 'application/ld+json' },
      '{"@context":"https://schema.org","@type":"Dataset","name":"Cotizaciones de dólar y monedas de DolarApi","alternateName":["DolarApi","dolarapi.com"],"description":"Cotizaciones públicas de dólar y otras monedas en América Latina, servidas por DolarApi en JSON estático por región y sin autenticación.","url":"https://dolarapi.com/","identifier":"https://dolarapi.com/v1/dolares","isAccessibleForFree":true,"inLanguage":"es-AR","license":"https://dolarapi.com/docs/uso.html","creator":{"@type":"Organization","name":"DolarApi.com","url":"https://dolarapi.com"},"publisher":{"@type":"Organization","name":"DolarApi.com","url":"https://dolarapi.com"},"keywords":["dólar","cotizaciones","monedas","Argentina","América Latina"],"distribution":[{"@type":"DataDownload","name":"Dólares en Argentina","encodingFormat":"application/json","contentUrl":"https://dolarapi.com/v1/dolares"}]}',
    ]
---

<script setup>
import Home from '@theme/components/Home.vue'
</script>

<Home />

## Guía para agentes

DolarApi expone cotizaciones por región en JSON estático. Preferí siempre el OpenAPI de la región como fuente de verdad de paths y schemas.

### Hosts y OpenAPI

- Argentina: `https://dolarapi.com/v1/*` — OpenAPI: `https://dolarapi.com/openapi.json`
- Resto: `https://{region}.dolarapi.com/v1/*` (`ve`, `bo`, `cl`, `uy`, `mx`, `br`, `co`) — OpenAPI: `https://{region}.dolarapi.com/openapi.json`
- Índice LLM: `https://dolarapi.com/llms.txt` (también en `/docs/llms.txt`)
- Specs en docs: `/docs/openapi.json`, `/docs/venezuela/openapi.json`, etc.
- Sitemap: `https://dolarapi.com/sitemap.xml`

### Negociación de contenido

- `Accept: text/html` → documentación HTML
- `Accept: text/markdown` → la misma URL en Markdown (`Content-Type: text/markdown`, `Vary: Accept`)
- Paths de API inexistentes responden `application/problem+json` con `code`, `detail` y `hint`

Las páginas Markdown son ayuda humana + resumen para LLM; el contrato de la API es OpenAPI.
