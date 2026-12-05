---
title: 'About'
description: 'Qué es DolarApi: API pública de cotizaciones de dólar y monedas en América Latina, sin autenticación.'
aside: false
outline: false
sidebar: false
prev: false
next: false
---

# About DolarApi

**DolarApi** es una API HTTP pública y gratuita que publica cotizaciones actualizadas del dólar y otras monedas en América Latina. El objetivo es que cualquier persona, aplicación o agente de software pueda leer precios sin registrarse, sin API keys y sin SDKs propietarios.

## Qué ofrecemos

La API sirve archivos JSON estáticos por path. En Argentina expone casas como oficial, blue, bolsa (MEP), contado con liquidación, mayorista, tarjeta y cripto, además de cotizaciones de otras monedas. Hay hosts regionales para Chile, Venezuela, Uruguay, México, Bolivia, Brasil y Colombia, cada uno con su propio OpenAPI.

No es un backend dinámico por request: los datos se generan con scrapers/cron y se publican en CDN. Eso da latencia baja y un contrato estable basado en OpenAPI.

## Para quién

- Desarrolladores que necesitan precios de referencia en apps, bots o dashboards.
- Agentes de IA que deben resolver “¿a cuánto está el dólar?” con una fuente predecible.
- Periodistas, docentes y analistas que quieren un endpoint simple para citar.

## Principios

1. **Abierto:** MIT en el código; los datos se pueden consultar y citar (ver [Uso de los datos](/uso)).
2. **Predecible:** paths y schemas viven en OpenAPI; los agentes deben preferir el spec de la región.
3. **Liviano:** sin autenticación; conviene cachear y no martillar el origen.

## Contacto y transparencia

- Contacto: [Contact](/contact) · [hi@enzonotario.me](mailto:hi@enzonotario.me)
- Privacidad: [Privacy](/privacidad)
- Código: [GitHub](https://github.com/enzonotario/esjs-dolar-api)
- Demo: [app.dolarapi.com](https://app.dolarapi.com)

DolarApi es un proyecto mantenido por [Enzo Notario](https://enzonotario.me). Las series pueden provenir de fuentes de terceros; citá también la fuente original cuando corresponda.
