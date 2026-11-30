import { defineAsyncComponent } from 'vue'

export default {
  ChartDolaresBrecha: defineAsyncComponent(() => import('./ChartDolaresBrecha.vue')),
  DolarCasaCard: defineAsyncComponent(() => import('./DolarCasaCard.vue')),
}
