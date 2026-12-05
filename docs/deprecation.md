---
title: 'Deprecation policy'
description: 'Cómo DolarApi versiona la API (/v1) y cómo avisa deprecaciones o retiros de paths.'
aside: false
outline: false
sidebar: false
prev: false
next: false
---

# Deprecation policy

## Versionado

La API pública se versiona en la **URL**:

- Actual: `/v1/...` en cada host (`dolarapi.com`, `ve.dolarapi.com`, …).
- OpenAPI de la región: `/openapi.json` (también bajo `/docs/.../openapi.json`).

No usamos un header de versión obligatorio. Si en el futuro aparece `/v2`, coexistirá con `/v1` durante un período de transición documentado aquí y en `llms.txt`.

## Qué puede cambiar sin aviso mayor

- Valores numéricos y `fechaActualizacion` (son datos vivos).
- Campos opcionales nuevos en objetos existentes (aditivos).
- Orden de elementos en listas.

## Qué consideramos breaking

- Eliminar un path publicado en OpenAPI.
- Renombrar o tipar de forma incompatible un campo `required`.
- Cambiar el significado de `casa` / `moneda` existentes.

## Cómo avisamos

1. Actualizamos esta página y el OpenAPI (`info.description` + responses).
2. Marcamos el path o campo en docs / `llms.txt` como *deprecated*.
3. Cuando el edge lo permita, podemos enviar headers `Deprecation` y `Sunset` (RFC 8594) en ese path.
4. Mantenemos el comportamiento viejo **al menos 90 días** después del anuncio público, salvo riesgo de seguridad o requisito legal.

## Paths retirados

Hoy no hay paths `/v1` anunciados para retiro. Los cambios históricos relevantes se documentan en el changelog del repositorio.

## Contacto

Dudas sobre compatibilidad: [hi@enzonotario.me](mailto:hi@enzonotario.me) · [Contact](/contact).
