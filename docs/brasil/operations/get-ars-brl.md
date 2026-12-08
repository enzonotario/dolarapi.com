---
aside: false
outline: false
title: Peso Argentino
head:
  - [
    'meta',
    {
      name: 'description',
      content: 'API de cotações de moedas estrangeiras no Brasil',
    },
  ]
  - [
    'meta',
    {
      name: 'keywords',
      content: 'brasil, dolar, euro, peso argentino, real, peso uruguaio, peso chileno, dolar api, dolar api brasil',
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
      content: 'API para obter o preço do Dólar no Brasil',
    },
  ]
  - [
    'meta',
    {
      property: 'og:description',
      content: 'API de cotações de moedas estrangeiras no Brasil',
    },
  ]
  - ['meta', { property: 'og:url', content: 'https://dolarapi.com' }]
  - ['meta', { property: 'og:site_name', content: 'DolarApi.com' }]
  - ['meta', { property: 'og:type', content: 'website' }]
  - ['meta', { property: 'og:locale', content: 'pt_BR' }]
  - ['meta', { property: 'twitter:card', content: 'summary_large_image' }]
  - ['meta', { property: 'twitter:description', content: 'API de cotações de moedas estrangeiras no Brasil' }]
  - ['meta', { property: 'twitter:title', content: 'API para obter o preço do Dólar no Brasil' }]
  - ['meta', { property: 'twitter:site', content: '@dolarapi' }]
  - ['meta', { property: 'twitter:creator', content: '@enzonotario_' }]
  - ['meta', { property: 'twitter:image', content: 'https://dolarapi.com/docs/assets/og.png' }]
  - ['meta', { property: 'twitter:url', content: 'https://dolarapi.com' }]
---

<script setup>
import { setRegionForSidebar } from '../../.vitepress/sidebar/sidebar.utils.js'

const spec = setRegionForSidebar('br')
</script>

<OAOperation :spec="spec" operationId="get-ars-brl" :hide-branding="false">

<template #description="description">
  <OAMarkdown
    v-if="description.operation.description"
    :content="description.operation.description"
  />

<DataSources :sources="description.operation['x-data-source']" />

</template>

<template #footer>

<!--@include: ./parts/get-ars-brl-footer.md -->

</template>

</OAOperation>

<llm-only>

## GET /v1/cotacoes/ars

Peso Argentino

Cotação do peso argentino em reais brasileiros

### Servers

- https://br.dolarapi.com — Produção
- http://localhost:5173 — Local

### Responses

- `200` — Retorna a cotação do Peso Argentino
- `404` — Resource not found (unknown path or casa/moneda).
- `405` — Method not allowed. The static API only supports GET (and HEAD).
- `500` — Unexpected server or CDN failure.

### OpenAPI

Source of truth for paths and schemas: https://br.dolarapi.com/openapi.json

</llm-only>

