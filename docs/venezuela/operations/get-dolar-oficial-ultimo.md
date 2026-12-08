---
aside: false
outline: false
title: Dólar Oficial (último publicado)
head:
  - [
    'meta',
    {
      name: 'description',
      content: 'API de cotizaciones de monedas extranjeras en Venezuela',
    },
  ]
  - [
    'meta',
    {
      name: 'keywords',
      content: 'chile, dolar, euro, peso argentino, real, peso uruguayo, dolar api, dolar api chile',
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
      content: 'API para obtener el precio del Dólar en Venezuela',
    },
  ]
  - [
    'meta',
    {
      property: 'og:description',
      content: 'API de cotizaciones de monedas extranjeras en Venezuela',
    },
  ]
  - ['meta', { property: 'og:url', content: 'https://dolarapi.com' }]
  - ['meta', { property: 'og:site_name', content: 'DolarApi.com' }]
  - ['meta', { property: 'og:type', content: 'website' }]
  - ['meta', { property: 'og:locale', content: 'es_AR' }]
  - ['meta', { property: 'twitter:card', content: 'summary_large_image' }]
  - ['meta', { property: 'twitter:description', content: 'API de cotizaciones de monedas extranjeras en Venezuela' }]
  - ['meta', { property: 'twitter:title', content: 'API para obtener el precio del Dólar en Venezuela' }]
  - ['meta', { property: 'twitter:site', content: '@dolarapi' }]
  - ['meta', { property: 'twitter:creator', content: '@enzonotario_' }]
  - ['meta', { property: 'twitter:image', content: 'https://dolarapi.com/docs/assets/og.png' }]
  - ['meta', { property: 'twitter:url', content: 'https://dolarapi.com' }]
---

<script setup>
import { setRegionForSidebar } from '../../.vitepress/sidebar/sidebar.utils.js'

const spec = setRegionForSidebar('ve')
</script>

<OAOperation :spec="spec" operationId="get-dolar-oficial-ultimo" :hide-branding="false">

<template #description="description">

Última cotización del Dólar Oficial publicada por el BCV, aunque su fecha valor sea de un día hábil futuro. Para la tasa vigente del día usá [](/operations/get-dolar-oficial).

<DataSources :sources="description.operation['x-data-source']" />

</template>

<template #footer>

<!--@include: ./parts/get-dolar-oficial-ultimo-footer.md -->

</template>

</OAOperation>

<llm-only>

## GET /v1/dolares/oficial/ultimo

Dólar Oficial (último publicado)

Última cotización del Dólar Oficial publicada por el BCV, aunque su fecha valor sea de un día hábil futuro. Para la tasa vigente del día usá [](/operations/get-dolar-oficial).

### Servers

- https://ve.dolarapi.com — Producción
- http://localhost:5173 — Local

### Responses

- `200` — Devuelve la última cotización publicada del Dólar Oficial
- `404` — Resource not found (unknown path or casa/moneda).
- `405` — Method not allowed. The static API only supports GET (and HEAD).
- `500` — Unexpected server or CDN failure.

### OpenAPI

Source of truth for paths and schemas: https://ve.dolarapi.com/openapi.json

</llm-only>

