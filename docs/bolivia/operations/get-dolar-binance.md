---
aside: false
outline: false
title: Dólar Binance
head:
  - [
    'meta',
    {
      name: 'description',
      content: 'API de cotizaciones de monedas extranjeras en Bolivia',
    },
  ]
  - [
    'meta',
    {
      name: 'keywords',
      content: 'bolivia, dolar, dolar api, dolar api bolivia',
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
      content: 'API para obtener el precio del Dólar en Bolivia',
    },
  ]
  - [
    'meta',
    {
      property: 'og:description',
      content: 'API de cotizaciones de monedas extranjeras en Bolivia',
    },
  ]
  - ['meta', { property: 'og:url', content: 'https://dolarapi.com' }]
  - ['meta', { property: 'og:site_name', content: 'DolarApi.com' }]
  - ['meta', { property: 'og:type', content: 'website' }]
  - ['meta', { property: 'og:locale', content: 'es_AR' }]
  - ['meta', { property: 'twitter:card', content: 'summary_large_image' }]
  - ['meta', { property: 'twitter:description', content: 'API de cotizaciones de monedas extranjeras en Bolivia' }]
  - ['meta', { property: 'twitter:title', content: 'API para obtener el precio del Dólar en Bolivia' }]
  - ['meta', { property: 'twitter:site', content: '@dolarapi' }]
  - ['meta', { property: 'twitter:creator', content: '@enzonotario_' }]
  - ['meta', { property: 'twitter:image', content: 'https://dolarapi.com/docs/assets/og.png' }]
  - ['meta', { property: 'twitter:url', content: 'https://dolarapi.com' }]
---

<script setup>
import { setRegionForSidebar } from '../../.vitepress/sidebar/sidebar.utils.js'

const spec = setRegionForSidebar('bo')
</script>

<OAOperation :spec="spec" operationId="get-dolar-binance" :hide-branding="false">

<template #description="description">
  <OAMarkdown
    v-if="description.operation.description"
    :content="description.operation.description"
  />

<DataSources :sources="description.operation['x-data-source']" />

</template>

<template #footer>

<!--@include: ./parts/get-dolar-binance-footer.md -->

</template>

</OAOperation>

<llm-only>

## GET /v1/dolares/binance

Dólar Binance

Cotización del dólar estadounidense en pesos bolivianos según Binance

### Servers

- https://bo.dolarapi.com — Producción
- http://localhost:5173 — Local

### Responses

- `200` — Devuelve la cotización del Dólar Estadounidense
- `404` — Resource not found (unknown path or casa/moneda).
- `405` — Method not allowed. The static API only supports GET (and HEAD).
- `500` — Unexpected server or CDN failure.

### OpenAPI

Source of truth for paths and schemas: https://bo.dolarapi.com/openapi.json

</llm-only>

