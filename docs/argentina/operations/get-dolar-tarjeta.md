---
aside: false
outline: false
title: Dólar Tarjeta
---

<script setup>
import { setRegionForSidebar } from '../../.vitepress/sidebar/sidebar.utils.js'

const spec = setRegionForSidebar('ar')
</script>

<OAOperation :spec="spec" operationId="get-dolar-tarjeta" :hide-branding="false">

<template #description="description">
  <OAMarkdown
    v-if="description.operation.description"
    :content="description.operation.description"
  />

<DataSources :sources="description.operation['x-data-source']" />

</template>

<template #footer>

<!--@include: ./parts/get-dolar-tarjeta-footer.md -->

</template>

</OAOperation>

<llm-only>

## GET /v1/dolares/tarjeta

Dólar Tarjeta

Es el valor de la cotización del dólar estadounidense en el mercado oficial, más el impuesto a las ganancias (30%).

### Servers

- https://dolarapi.com — Producción

### Responses

- `200` — Devuelve el valor del Dólar Tarjeta
- `404` — Resource not found (unknown path or casa/moneda).
- `405` — Method not allowed. The static API only supports GET (and HEAD).
- `500` — Unexpected server or CDN failure.

### OpenAPI

Source of truth for paths and schemas: https://dolarapi.com/openapi.json

</llm-only>

