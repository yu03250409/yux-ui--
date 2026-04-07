# 快速开始

## 安装

```bash
pnpm add @yux-ui/vue
```

## 全局注册

```ts
import { createApp } from 'vue'
import App from './App.vue'
import YuxUI from '@yux-ui/vue'

createApp(App).use(YuxUI).mount('#app')
```

## 按需使用

```ts
import YuxButton from '@yux-ui/vue/button'
import { message } from '@yux-ui/vue/message'
```

> 详细引入说明见「指南 / 引入方式」。
