# Form

用于表单布局、校验与提交，包含：

1. `YuxForm`
2. `YuxFormItem`

## 基础示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'

const model = reactive({
  name: '',
})

const rules = {
  name: [{ required: true, message: 'Name is required' }],
}

const handleSubmit = (payload: typeof model) => {
  console.log('submit', payload)
}
</script>

<template>
  <YuxForm
    :model="model"
    :rules="rules"
    show-actions
    @submit="handleSubmit"
  >
    <YuxFormItem label="Name" prop="name" required>
      <input v-model="model.name" />
    </YuxFormItem>
  </YuxForm>
</template>
```

## 特性

1. `provide/inject` 管理上下文。  
2. `required` + `validator` 双模式校验。  
3. 内置默认按钮区（已集成 `Button` 组件）。  
4. 暴露 `validate` / `resetFields`。  

