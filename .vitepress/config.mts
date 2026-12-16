import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type DefaultTheme } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const docsRoot = path.resolve(__dirname, '..')

const EXCLUDED_DIRS = new Set(['.vitepress', 'node_modules', '.git', 'public'])

function extractTitle(filePath: string, fallback: string): string {
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    const match = content.match(/^#\s+(.+)$/m)
    if (match) {
      const clean = match[1].replace(/`/g, '').trim()
      return clean.length > 62 ? clean.slice(0, 59) + '...' : clean
    }
  } catch {
    // Fallback to filename
  }
  return fallback
}

function collectRewrites(): Record<string, string> {
  const rewrites: Record<string, string> = {}

  function walk(dir: string) {
    if (!fs.existsSync(dir)) return
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!EXCLUDED_DIRS.has(entry.name)) {
          walk(path.join(dir, entry.name))
        }
      } else if (entry.name === 'README.md') {
        const rel = path.relative(docsRoot, path.join(dir, entry.name)).replace(/\\/g, '/')
        if (rel !== 'README.md') {
          rewrites[rel] = rel.replace(/README\.md$/, 'index.md')
        }
      }
    }
  }

  walk(docsRoot)
  return rewrites
}

function buildSectionItems(relDir: string): DefaultTheme.SidebarItem[] {
  const fullDir = path.join(docsRoot, relDir)
  if (!fs.existsSync(fullDir)) return []

  const entries = fs.readdirSync(fullDir, { withFileTypes: true })
  const items: DefaultTheme.SidebarItem[] = []

  const hasReadme = entries.some((e) => e.isFile() && e.name === 'README.md')
  if (hasReadme) {
    items.push({
      text: 'الفهرس ونظرة عامة',
      link: `/${relDir.replace(/\\/g, '/')}/`,
    })
  }

  const mdFiles = entries
    .filter((e) => e.isFile() && e.name.endsWith('.md') && e.name !== 'README.md')
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))

  for (const file of mdFiles) {
    const base = file.name.replace(/\.md$/, '')
    const fullFile = path.join(fullDir, file.name)
    items.push({
      text: extractTitle(fullFile, base),
      link: `/${relDir.replace(/\\/g, '/')}/${base}`,
    })
  }

  const subDirs = entries
    .filter((e) => e.isDirectory() && !EXCLUDED_DIRS.has(e.name))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))

  for (const sub of subDirs) {
    const subRel = `${relDir}/${sub.name}`.replace(/\\/g, '/')
    const subItems = buildSectionItems(subRel)
    if (subItems.length > 0) {
      const subReadme = path.join(docsRoot, subRel, 'README.md')
      const title = fs.existsSync(subReadme) ? extractTitle(subReadme, sub.name) : sub.name
      items.push({
        text: title,
        collapsed: true,
        items: subItems,
      })
    }
  }

  return items
}

export default withMermaid(
  defineConfig({
    title: 'AI Projects & Architecture Hub',
    description: 'التوثيق الهندسي الكامل للمشاريع الإنتاجية، الدروس المستفادة، والتجارب التطبيقية',
    lang: 'ar',
    dir: 'rtl',
    rewrites: collectRewrites(),
    ignoreDeadLinks: [/^http:\/\/localhost/, /\.ipynb$/, /\.py$/, /\.txt$/, /\.json$/, /\.ya?ml$/],
    head: [
      ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
      ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
      [
        'link',
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap',
        },
      ],
    ],
    markdown: {
      math: true,
      languageAlias: {
        env: 'ini',
        dotenv: 'ini',
      },
      container: {
        tipLabel: 'قاعدة هندسية',
        warningLabel: 'تنبيه إنتاجي',
        infoLabel: 'ملاحظة معمارية',
      },
    },
    themeConfig: {
      siteTitle: 'AI Projects Hub',
      search: {
        provider: 'local',
        options: {
          translations: {
            button: {
              buttonText: 'بحث',
              buttonAriaLabel: 'بحث في توثيق المشاريع',
            },
            modal: {
              noResultsText: 'لا توجد نتائج مطابقة',
              resetButtonTitle: 'مسح البحث',
              footer: {
                selectText: 'للاختيار',
                navigateText: 'للتنقل',
                closeText: 'للإغلاق',
              },
            },
          },
        },
      },
      nav: [
        { text: 'الرئيسية', link: '/' },
        {
          text: 'المشاريع الأساسية',
          items: [
            { text: 'HR Policy RAG Assistant', link: '/project-docs/hr-policy-rag/' },
            { text: 'Tab3 (AI FDE E-Commerce)', link: '/project-docs/ai-fde-ecommerce/' },
            { text: 'Smart Fitness Coach AI', link: '/project-docs/smart-fitness-coach/' },
          ],
        },
        { text: 'الدروس المستفادة', link: '/project-deep-dives/' },
        {
          text: 'التجارب والـ Demos',
          items: [
            { text: 'SQL Data Explorer Agent', link: '/experiments/sql-data-explorer-agent/' },
            { text: 'Task & Notes Agent', link: '/experiments/task-notes-agent/' },
            { text: 'RepoMind (Experiment)', link: '/experiments/repomind-agent/' },
            { text: 'Adaptive Tech Assistant', link: '/experiments/adaptive-tech-assistant/' },
            { text: 'Multimodal Vision RAG', link: '/experiments/multimodal-vision-rag/' },
          ],
        },
      ],
      sidebar: [
        {
          text: 'المشاريع الأساسية (Core CV)',
          collapsed: false,
          items: [
            { text: 'HR Policy RAG Assistant', collapsed: true, items: buildSectionItems('project-docs/hr-policy-rag') },
            { text: 'Tab3 (AI FDE E-Commerce)', collapsed: true, items: buildSectionItems('project-docs/ai-fde-ecommerce') },
            { text: 'Smart Fitness Coach AI', collapsed: true, items: buildSectionItems('project-docs/smart-fitness-coach') },
          ],
        },
        {
          text: 'الدروس المستفادة وتحليل المشاريع',
          collapsed: false,
          items: buildSectionItems('project-deep-dives'),
        },
        {
          text: 'التجارب وFocused Demos',
          collapsed: true,
          items: [
            { text: 'SQL Data Explorer Agent', collapsed: true, items: buildSectionItems('experiments/sql-data-explorer-agent') },
            { text: 'Task & Notes Agent', collapsed: true, items: buildSectionItems('experiments/task-notes-agent') },
            { text: 'RepoMind (Experiment)', collapsed: true, items: buildSectionItems('experiments/repomind-agent') },
            { text: 'Adaptive Tech Assistant', collapsed: true, items: buildSectionItems('experiments/adaptive-tech-assistant') },
            { text: 'Multimodal Vision RAG', collapsed: true, items: buildSectionItems('experiments/multimodal-vision-rag') },
          ],
        },
      ],
      outline: {
        level: [2, 3],
        label: 'محتويات الصفحة',
      },
      docFooter: {
        prev: 'السابق',
        next: 'التالي',
      },
      darkModeSwitchLabel: 'المظهر',
      sidebarMenuLabel: 'القائمة',
      returnToTopLabel: 'العودة للأعلى',
    },
    mermaid: {
      theme: 'neutral',
    },
  })
)
