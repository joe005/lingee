# Upload 上传

文件上传组件，支持点击和拖拽上传。

- 导入：`import { Upload } from "lingee-ui";`
- 可用类型：`UploadProps`, `UploadFile`, `UploadFileStatus`, `CustomRequestOptions`, `CustomRequestReturn`, `RejectReason`, `FileItemActions`, `UploadListType`

## 最小示例

```tsx
import { Upload, Button } from "lingee-ui";

export default function BasicDemo() {
  return (
    <Upload
      onChange={(fileList) => console.log("File list:", fileList)}
    >
      <Button>Click to upload</Button>
    </Upload>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `accept` | 接受的文件类型 | `string` | - |
| `multiple` | 是否允许多选 | `boolean` | `false` |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `drag` | 是否启用拖拽上传 | `boolean` | `false` |
| `maxCount` | 最大文件数量 | `number` | - |
| `maxSize` | 单文件最大大小（字节） | `number` | - |
| `fileList` | 文件列表（受控） | `UploadFile[]` | - |
| `showFileList` | 是否显示文件列表 | `boolean` | `true` |
| `listType` | 文件列表形态，`picture-card` 为图片缩略卡片 | `"text" \| "picture-card"` | `"text"` |
| `onChange` | 文件列表变化回调 | `(fileList: UploadFile[]) => void` | - |
| `onReject` | 校验未通过回调 | `(files: File[], reason: "size" \| "type" \| "count") => void` | - |
| `customRequest` | 自定义上传请求。与 `action` 同时传入时优先 | `(options: CustomRequestOptions) => { abort }` | - |
| `action` | 上传地址，传入即启用内置 XHR（含真实进度） | `string \| (file) => string \| Promise<string>` | - |
| `method` | 请求方法。仅 `action` 模式生效 | `"POST" \| "PUT" \| "PATCH"` | `POST` |
| `headers` | 附加请求头。仅 `action` 模式生效 | `Record<string, string>` | - |
| `data` | 附加表单字段。仅 `action` 模式生效 | `Record<string, unknown> \| (file) => Record<string, unknown>` | - |
| `name` | 表单中文件字段名。仅 `action` 模式生效 | `string` | `file` |
| `withCredentials` | 跨域是否带 cookie。仅 `action` 模式生效 | `boolean` | `false` |
| `directory` | 是否选择文件夹（拖拽时递归遍历子目录） | `boolean` | `false` |
| `beforeUpload` | 上传前钩子，返回 `false` 阻止、返回 `File`/`Blob` 替换待传文件 | `(file, fileList) => boolean \| File \| Blob \| Promise<...>` | - |
| `pasteable` | 是否支持粘贴文件（如截图） | `boolean` | `false` |
| `validateAccept` | 是否按 `accept` 校验类型，拦住拖拽与粘贴 | `boolean` | `false` |
| `defaultFileList` | 非受控默认文件列表 | `UploadFile[]` | - |
| `onRemove` | 移除前拦截，返回 `false` 或 reject 阻止移除 | `(file: UploadFile) => boolean \| void \| Promise<boolean>` | - |
| `renderItem` | 自定义文件列表项渲染 | `(file: UploadFile, actions: FileItemActions) => ReactNode` | - |
| `children` | 触发区域 | `ReactNode` | - |

## 内置 XHR 上传

传入 `action` 即启用内置请求，无需自行实现 `customRequest`，进度来自真实的 XHR `progress` 事件：

```tsx
<Upload
  action="/api/upload"
  name="file"
  headers={{ Authorization: `Bearer ${token}` }}
  data={(file) => ({ filename: file.name })}
  onChange={setFileList}
>
  <Button>上传</Button>
</Upload>
```

## 上传前处理文件

`beforeUpload` 在内置校验（类型/数量/大小）通过之后执行。返回 `File` 或 `Blob` 可替换实际上传的文件，用于压缩、转格式等场景；原始文件仍保留在 `originFile` 上：

```tsx
<Upload
  action="/api/upload"
  beforeUpload={async (file) => {
    if (!file.type.startsWith("image/")) return true;
    return await compressImage(file);
  }}
>
  <Button>上传图片</Button>
</Upload>
```

返回 `false` 或 reject 则阻止该文件上传。

## 文件夹上传

`directory` 开启后点击选择整个目录，拖拽时递归遍历子目录。目录内的文件不经过选择器，组件会强制按 `accept` 过滤：

```tsx
<Upload directory accept=".png,.jpg" onChange={setFileList}>
  <Button>选择文件夹</Button>
</Upload>
```
