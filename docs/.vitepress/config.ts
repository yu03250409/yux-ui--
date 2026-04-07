import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Yux UI',
  description: 'Vue3 component library docs',
  themeConfig: {
    nav: [
      { text: '指南', link: '/guide/getting-started' },
      { text: '组件', link: '/components/button' },
    ],
    sidebar: [
      {
        text: '指南',
        items: [
          { text: '快速开始', link: '/guide/getting-started' },
          { text: '引入方式', link: '/guide/import' },
        ],
      },
      {
        text: '组件',
        items: [
          { text: 'Button', link: '/components/button' },
          { text: 'Form', link: '/components/form' },
          { text: 'Message', link: '/components/message' },
          { text: 'Upload', link: '/components/upload' },
        ],
      },
    ],
  },
})
