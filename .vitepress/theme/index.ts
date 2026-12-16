import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import QuickFlashcards from './components/QuickFlashcards.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('QuickFlashcards', QuickFlashcards)
  },
} satisfies Theme
