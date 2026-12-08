---
aside: false
outline: false
title: Estado de la API
---

<script setup>
import { setRegionForSidebar } from '../../.vitepress/sidebar/sidebar.utils.js'

const spec = setRegionForSidebar('ar')
</script>

<OAOperation :spec="spec" operationId="get-estado" :hide-branding="false">

<template #description="description">
  <OAMarkdown
    v-if="description.operation.description"
    :content="description.operation.description"
  />

</template>

<template #footer>

<!--@include: ./parts/get-estado-footer.md -->

</template>

</OAOperation>

<llm-only>

## GET /v1/estado

Estado de la API

Devuelve el estado de la API.

### Servers

- https://dolarapi.com — Producción

### Responses

- `200` — Devuelve el estado de la API
- `404` — Resource not found (unknown path or casa/moneda).
- `405` — Method not allowed. The static API only supports GET (and HEAD).
- `500` — Unexpected server or CDN failure.

### OpenAPI

Source of truth for paths and schemas: https://dolarapi.com/openapi.json

</llm-only>

