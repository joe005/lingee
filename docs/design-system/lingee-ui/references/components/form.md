# Form 表单

数据录入和校验组件，支持垂直、水平、行内布局。

- 导入：`import { Form } from "lingee-ui";`
- 可用类型：`FormProps`, `FormItemProps`, `FormInstance`, `FormLayout`, `Rule`

## 最小示例

```tsx
import { Form, Input, Button } from "lingee-ui";

export default function BasicDemo() {
  return (
    <Form layout="vertical" onFinish={(values) => console.log(values)}>
      <Form.Item label="Username" name="username" required>
        <Input placeholder="Enter your username" />
      </Form.Item>
      <Form.Item label="Password" name="password" required>
        <Input type="password" placeholder="Enter your password" />
      </Form.Item>
      <Form.Item>
        <Button variant="primary" htmlType="submit">
          Submit
        </Button>
      </Form.Item>
    </Form>
  );
}
```

## API

### Form

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `layout` | 表单布局 | `"vertical" \| "horizontal" \| "inline"` | `"vertical"` |
| `labelWidth` | 标签宽度（水平布局时） | `number` | - |
| `initialValues` | 表单初始值 | `Record<string, any>` | - |
| `form` | Form 实例（useForm 创建） | `FormInstance` | - |
| `onFinish` | 提交且校验通过回调 | `(values) => void` | - |
| `onFinishFailed` | 校验失败回调 | `() => void` | - |
| `onValuesChange` | 字段值变化回调 | `(changedValues, allValues) => void` | - |
| `requiredMark` | 是否在必填项标签后显示 `*` | `boolean` | `true` |

### Form.Item

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `label` | 标签文本 | `ReactNode` | - |
| `name` | 字段名 | `string` | - |
| `required` | 是否必填 | `boolean` | `false` |
| `rules` | 校验规则 | `Rule[]` | - |
| `valuePropName` | 值属性名 | `string` | `"value"` |
| `trigger` | 触发 onChange 的 prop 名 | `string` | `"onChange"` |
| `getValueFromEvent` | 从事件参数中提取值 | `(...args: unknown[]) => unknown` | - |
| `requiredMessage` | 必填提示文案，配合 `required` 使用 | `string` | - |
| `tooltip` | 标签后的提示信息 | `ReactNode` | - |
| `extra` | 额外说明，显示在控件下方 | `ReactNode` | - |
| `errorMessage` | 外部传入的错误信息，非空时显示在控件下方并进入错误态；带 `name` 时优先于校验结果。布尔值、`null` 和空串视为没有错误 | `ReactNode` | - |
| `injectError` | 出错时（校验失败或传入 `errorMessage`）是否向子控件注入 `error={true}` | `boolean` | `true` |

### Form.useForm

返回 `[form]` 实例，提供 `resetFields()`、`setFieldsValue()`、`getFieldsValue()` 等方法。
