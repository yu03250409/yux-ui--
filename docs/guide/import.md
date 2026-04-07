# 引入方式

本组件库支持以下能力同时成立：

1. 全局引入（`app.use`）
2. 按需引入（子路径）
3. 双格式输出（ESM + CJS）

---

## 全局引入

适合后台项目快速接入：

```ts
import { createApp } from 'vue'
import App from './App.vue'
import YuxUI from '@yux-ui/vue'

createApp(App).use(YuxUI).mount('#app')
```

`@yux-ui/vue` 默认导出 `install`，会注册：

- `YuxButton`
- `YuxForm`
- `YuxUpload`

`message` 为函数式 API，按需从命名导出使用。

---

## 按需引入

适合对包体积敏感的项目：

```ts
import YuxButton from '@yux-ui/vue/button'
import YuxForm from '@yux-ui/vue/form'
import { message } from '@yux-ui/vue/message'
import YuxUpload from '@yux-ui/vue/upload'
```

说明：

1. 每个子路径是独立入口，可单独引入。  
2. 结合 ESM 与 Tree-shaking，未使用模块不会进入最终产物。  

---

## 自动按需引入（Vite）

可使用 `unplugin-vue-components` 做自动注册：

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'

export default defineConfig({
  plugins: [
    vue(),
    Components({
      resolvers: [
        (name) => {
          if (name === 'YuxButton') return { from: '@yux-ui/vue/button' }
          if (name === 'YuxForm' || name === 'YuxFormItem') return { from: '@yux-ui/vue/form' }
          if (name === 'YuxUpload') return { from: '@yux-ui/vue/upload' }
          return undefined
        },
      ],
    }),
  ],
})
```

---

## 输出格式

每个入口都同时输出：

1. ESM：`*.mjs`
2. CJS：`*.cjs`

并通过 `exports` 字段提供子路径映射，兼容现代构建工具和 Node CommonJS 场景。
