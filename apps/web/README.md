# 呱呱 Web

呱呱的浏览器端应用，负责咨询资料采集、图片上传、起卦过渡、流式解读、追问和历史回看。

## 开发

```bash
pnpm install
pnpm dev
```

默认地址为 `http://127.0.0.1:5173`。开发服务器会把 `/api` 和 `/health` 代理到 `http://127.0.0.1:8000`。

## 构建

```bash
pnpm build
pnpm preview
```

生产环境通过 `VITE_API_BASE_URL` 指定 API 地址；留空时使用同源 `/api`。
