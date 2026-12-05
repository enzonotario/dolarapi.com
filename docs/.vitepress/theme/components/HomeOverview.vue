<template>
  <section class="home-overview" aria-labelledby="home-overview-title">
    <h2 id="home-overview-title">
      Cotizaciones de dólar y monedas para América Latina
    </h2>
    <p>
      DolarApi.com es una API HTTP pública y gratuita que expone cotizaciones actualizadas
      del dólar y otras monedas en formato JSON estático. No requiere autenticación ni claves:
      cada path bajo <code>/v1/</code> corresponde a un archivo JSON listo para consumir desde
      aplicaciones, scripts, hojas de cálculo o agentes de IA. El objetivo es que cualquier
      cliente pueda leer precios sin SDKs propietarios ni registros previos.
    </p>

    <h3>Qué incluye</h3>
    <p>
      En Argentina encontrás dólares oficial, blue, bolsa, contado con liquidación, mayorista,
      cripto y tarjeta, además de cotizaciones de otras monedas. Hay hosts regionales para
      Chile, Venezuela, Uruguay, México, Bolivia, Brasil y Colombia, cada uno con su propio
      OpenAPI y documentación. Las respuestas incluyen compra, venta y fecha de actualización
      cuando la fuente lo publica.
    </p>

    <h3>Cómo empezar</h3>
    <p>
      Probá <a href="https://dolarapi.com/v1/dolares">https://dolarapi.com/v1/dolares</a> para
      el listado de Argentina, o
      <a href="https://dolarapi.com/v1/dolares/oficial">/v1/dolares/oficial</a> para una casa
      puntual. El contrato completo está en
      <a href="https://dolarapi.com/openapi.json">openapi.json</a>. Los agentes pueden usar
      <a href="https://dolarapi.com/llms.txt">llms.txt</a> y pedir
      <code>Accept: text/markdown</code> en la documentación para obtener Markdown en lugar de HTML.
    </p>

    <h3>Diseño para máquinas</h3>
    <p>
      La API no es un backend dinámico: son archivos JSON generados y publicados en CDN.
      Eso implica latencia baja, cache predecible y errores claros cuando un path no existe
      (JSON con código, detalle e indicaciones). La documentación humana vive en
      <a href="https://dolarapi.com/docs/">/docs/</a>, con índice por región y ejemplos de uso.
      El proyecto es open source bajo licencia MIT en
      <a href="https://github.com/enzonotario/esjs-dolar-api">GitHub</a>.
    </p>

    <h3>Buenas prácticas de consumo</h3>
    <p>
      Cacheá respuestas respetando encabezados HTTP, no golpees el origen más de lo necesario y
      tratá los campos nulos como ausencia de dato (no como cero). Para series o paneles, preferí
      endpoints de listado y filtrá en el cliente. Si integrás un agente, empezá por
      <a href="https://dolarapi.com/llms.txt">llms.txt</a> y el OpenAPI de la región antes de
      adivinar paths: un 404 JSON con <code>hint</code> te indica dónde mirar. También podés
      revisar el <a href="https://dolarapi.com/sitemap.xml">sitemap</a> y la guía de
      <a href="https://dolarapi.com/docs/uso.html">uso de los datos</a> para límites y atribución.
    </p>
  </section>
</template>

<style scoped>
.home-overview {
  width: 100%;
  max-width: 42rem;
  margin: 0 auto;
  padding: 0 0.5rem 2rem;
  color: #374151;
  line-height: 1.65;
  font-size: 1rem;
}

.dark .home-overview {
  color: #d1d5db;
}

.home-overview h2 {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #111827;
  margin: 0 0 0.75rem;
  border: 0;
  padding: 0;
}

.dark .home-overview h2 {
  color: #f9fafb;
}

.home-overview h3 {
  font-size: 1.125rem;
  font-weight: 650;
  color: #111827;
  margin: 1.5rem 0 0.5rem;
  border: 0;
  padding: 0;
}

.dark .home-overview h3 {
  color: #f3f4f6;
}

.home-overview p {
  margin: 0 0 0.75rem;
}

.home-overview a {
  color: #4338ca;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.dark .home-overview a {
  color: #a5b4fc;
}

.home-overview code {
  font-size: 0.9em;
  padding: 0.1em 0.35em;
  border-radius: 0.25rem;
  background: rgba(99, 102, 241, 0.08);
}
</style>
