# Message

用于全局反馈提示，支持函数式调用、自动关闭、多条堆叠、`loading` 状态和 `promise` 联动。

## 基础用法

```ts
import { message } from '@yux-ui/message'

message('保存成功')
```

## 不同状态

```ts
message.success('操作成功')
message.info('这是提示信息')
message.warning('请注意风险')
message.error('操作失败')
message.loading('正在处理中...')
```

## 配置项

```ts
message({
  message: '上传完成',
  type: 'success',
  duration: 3000,
  showClose: true,
  offset: 20,
  onClose: () => {
    console.log('closed')
  },
})
```

## Promise 联动（推荐）

```ts
message({
  type: 'loading',
  message: '正在上传...',
  promise: uploadFile().then(() => ({
    type: 'success',
    message: '上传成功',
  })),
})
```

说明：

1. `promise` 结束后会自动关闭当前 `loading`。  
2. `resolve` 时会自动弹出下一条成功提示（默认 `success`）。  
3. `reject` 时会自动弹出错误提示（默认 `error`）。  

## 手动关闭

```ts
const handler = message({
  message: '处理中...',
  duration: 0,
  showClose: true,
})

handler.close()
```

## 关闭全部

```ts
message.closeAll()
```

## API

### `message(options | text)`

- 参数类型：
  - `string`
  - `MessageOptions`
- 返回值：`MessageHandler`

### `message.success/info/warning/error/loading(options | text)`

- 参数类型同 `message`
- 自动注入对应 `type`
- 返回值：`MessageHandler`

### `message.closeAll()`

- 关闭当前页面全部消息实例

## MessageOptions

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| message | `string` | - | 消息内容 |
| type | `'success' \| 'info' \| 'warning' \| 'error' \| 'loading'` | `'info'` | 消息类型 |
| duration | `number` | `3000` | 自动关闭时间（ms），`0` 表示不自动关闭 |
| showClose | `boolean` | `false` | 是否显示关闭按钮 |
| offset | `number` | `20` | 距离视口顶部偏移 |
| promise | `Promise<MessageOptions \| string \| void>` | - | 异步联动，结束后自动切换消息 |
| onClose | `() => void` | - | 关闭回调 |

## MessageHandler

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| close | `() => void` | 关闭当前消息 |

## 说明

1. 组件内部会自动处理多条消息堆叠偏移，不需要业务手动计算位置。  
2. `loading` 或带 `promise` 的消息默认不自动关闭（`duration` 默认按 `0` 处理）。  
3. `message.closeAll()` 适合路由切换或全局异常时统一清理提示。  
