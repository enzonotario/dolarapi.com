---
title: 'API para obtener el precio del Dólar en Uruguay'
description: 'API para Dólar, Euro, Peso Argentino, Real, Peso Uruguayo'
aside: false
outline: false

next:
  text: 'Cotizaciones'
  link: '/uruguay/operations/get-cotizaciones'

head:
  - [
    'meta',
    {
      name: 'description',
      content: 'API de cotizaciones de monedas extranjeras en Uruguay',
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
      content: 'API para obtener el precio del Dólar en Uruguay',
    },
  ]
  - [
    'meta',
    {
      property: 'og:description',
      content: 'API de cotizaciones de monedas extranjeras en Uruguay',
    },
  ]
  - ['meta', { property: 'og:url', content: 'https://dolarapi.com' }]
  - ['meta', { property: 'og:site_name', content: 'DolarApi.com' }]
  - ['meta', { property: 'og:type', content: 'website' }]
  - ['meta', { property: 'og:locale', content: 'es_AR' }]
  - ['meta', { property: 'twitter:card', content: 'summary_large_image' }]
  - ['meta', { property: 'twitter:description', content: 'API de cotizaciones de monedas extranjeras en Uruguay' }]
  - ['meta', { property: 'twitter:title', content: 'API para obtener el precio del Dólar en Uruguay' }]
  - ['meta', { property: 'twitter:site', content: '@dolarapi' }]
  - ['meta', { property: 'twitter:creator', content: '@enzonotario_' }]
  - ['meta', { property: 'twitter:image', content: 'https://dolarapi.com/docs/assets/og.png' }]
  - ['meta', { property: 'twitter:url', content: 'https://dolarapi.com' }]
---

<script setup>
</script>

# DolarApi.com <small class="ml-2 text-sm">Región <span class="bg-indigo-100 text-indigo-800 dark:bg-indigo-800 dark:!text-indigo-50 px-2 py-1 rounded-md">Uruguay</span></small>

API desarrollada en [EsJS](https://es.js.org?ref=dolarapi.com) que brinda información actualizada sobre las cotizaciones de monedas extranjeras en Uruguay.

¿Encontraste útil esta API? **¡Dejá tu ⭐ en [GitHub](https://github.com/enzonotario/esjs-dolar-api)!**

<div class="flex justify-center items-center gap-3">
<a href="https://github.com/enzonotario/esjs-dolar-api" target="_blank" class="flex justify-center items-center gap-1 px-4 py-2 bg-black !text-white hover:bg-gray-800 dark:bg-white dark:!text-black dark:hover:bg-gray-100 dark:hover:!text-black rounded-full !no-underline !font-bold">
<span class="i-mdi-github w-5 h-5" />
Ver en GitHub
</a>
</div>

## Base URL

```
https://uy.dolarapi.com
```

## Otras fuentes

[Cambio Uruguay](https://api.cambio-uruguay.com/api-docs) también disponibiliza cotizaciones de Uruguay, con mayor variedad de datos: casas de cambio, históricos y series regionales.

<llm-only>

## Guía para agentes — Uruguay

- Base URL: `https://uy.dolarapi.com`
- Endpoints: `https://uy.dolarapi.com/v1/*`
- OpenAPI (preferir): https://uy.dolarapi.com/openapi.json
- Spec en docs: https://dolarapi.com/docs/uruguay/openapi.json

La fuente de verdad de paths y schemas es el OpenAPI. Las páginas Markdown son ayuda humana + resumen LLM.

</llm-only>


## Aviso Legal

DolarApi.com es un proyecto de código abierto que brinda datos de fuentes públicas. Para más información, consulta la seción de [Aviso Legal](/legal). El tratamiento de la IP y de otros datos de conexión está en [Privacidad](/privacidad).

## Sponsors

<SponsorsAvatars />
