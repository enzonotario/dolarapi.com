---
title: 'Uso de los datos'
description: 'Condiciones de uso de los datos que sirve la API de DolarApi: copia local, cita, fuentes de terceros y frecuencia de consulta.'
aside: false
outline: false
sidebar: false
prev: false
next: false
---

# Uso de los datos

**Actualización:** 15 de octubre de 2026.

## Qué cubre esta página

Esta página indica cómo se pueden usar los datos que sirve la API de DolarApi. El programa del proyecto tiene otra licencia.

## El programa y los datos

El código está bajo la [licencia MIT](https://github.com/enzonotario/esjs-dolar-api/blob/main/LICENSE). Esa licencia cubre el programa. No cubre las series.

## Uso permitido

Se puede consultar la API y usar las respuestas. Eso incluye conservar una copia local y publicar un trabajo basado en esos datos.

Una publicación que use estos datos tiene que citar el servicio.

## Cita

> DolarApi <https://dolarapi.com>

## Fuentes de terceros

Parte de las series proviene de terceros. Recomendamos citar también la fuente original. DolarApi no cambia la licencia de esa serie y no la reemplaza.

## Frecuencia y rate limits

No hay un máximo numérico estricto de consultas en el plan público actual. Aun así, las respuestas de `/v1/*` anuncian headers `RateLimit-Limit`, `RateLimit-Remaining` y `RateLimit-Policy` como guía para que agentes y clientes se autorregulen. Si en el futuro se devolviera HTTP 429, vendría con `Retry-After`.

Conviene conservar una copia local y no repetir la misma consulta en un bucle. Una consulta cada 3 horas y por serie es una medida adecuada.

## Errores

Los errores tipados se documentan en OpenAPI como `ProblemDetails` (RFC 9457 / `application/problem+json`) con `code`, `title`, `detail` y `hint`.

## Versionado

Ver la [política de deprecación](/deprecation).

## Cambios

Esta página se puede actualizar. Vale la fecha de arriba.
