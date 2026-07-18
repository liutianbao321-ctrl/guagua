# 呱呱 Guagua

> AI-first 中文问卦应用的社区预览版。

[English](README_EN.md) | [免责声明](DISCLAIMER.md) | [安全说明](SECURITY.md) | [贡献指南](CONTRIBUTING.md)

呱呱把自然语言提问、轻量起卦、AgentScope Agent、通义模型流式解读和会话追问串成一个完整的本地体验。当前开源版本面向学习、研究和二次开发，只提供源代码，不提供官方在线体验服务。

## 功能

- 六爻与梅花易数两种轻量起卦方式
- 铁口直断、温和引导、学术解析三种表达风格
- 问事、感情、事业、财运、家宅、手相和面相资料流程
- DashScope 通义文本与视觉模型调用
- AgentScope 2.x 单 Agent 与多 Skill 编排
- SSE 流式解读、追问建议与同一卦象续聊
- React 19 响应式前端与起卦动效
- SQLite 本地会话历史和本地图片存储

## 开源版边界

这个仓库是本地单用户社区预览版，不是可直接对公网开放的托管服务：

- 没有账号、租户隔离和权限系统。
- 没有公网 API 限流、计费和滥用防护。
- 不包含生产服务器配置、部署凭据、在线体验地址或运维脚本。
- 起卦与排盘采用轻量实现，不等同于专业确定性排盘引擎。
- 图片分析不进行身份识别、医学诊断或生物特征判断。

请勿在未补充鉴权、会话隔离、限流、隐私删除和安全审计前直接暴露到公网。

## 技术架构

```text
React + Vite
      |
      | HTTP / SSE
      v
FastAPI + AgentScope
      |                 \
      |                  \ DashScope Qwen / Qwen-VL
      v
SQLite + local uploads
```

详细说明见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## 项目结构

```text
guagua/
├── apps/web/          # React + Vite 前端
├── apps/api/          # FastAPI + AgentScope 后端
├── skills/            # 六爻、梅花、人设、追问和安全 Skill
├── data/              # 64 卦公版基础数据
├── scripts/           # 本地冒烟脚本
└── .env.example       # 环境变量模板
```

## 本地启动

### 环境要求

- Python 3.11+
- Node.js 20+
- pnpm 9+
- uv
- DashScope API Key

### 1. 配置

```bash
cp .env.example .env
```

编辑根目录 `.env`，至少填写：

```env
DASHSCOPE_API_KEY=your_dashscope_api_key
QWEN_MODEL=qwen-plus
QWEN_VL_MODEL=qwen-vl-plus
DATABASE_URL=
STORAGE_FALLBACK=sqlite
OBJECT_STORAGE_BACKEND=local
```

密钥只放在 `.env`，不要提交到 Git。

### 2. 安装

```bash
uv sync --project apps/api
pnpm install
```

### 3. 启动

终端一：

```bash
pnpm dev:api
```

终端二：

```bash
pnpm dev:web
```

浏览器访问 `http://127.0.0.1:5173`。

## 测试

```bash
cd apps/api
./.venv/bin/python -m unittest discover -s tests -v
cd ../..
pnpm lint:web
pnpm build:web
```

后端启动后还可以执行：

```bash
./scripts/smoke_chat.sh
```

该命令会真实调用模型并产生 API 费用。

## 数据与隐私

- 本地默认数据位于 `data/guagua.db` 和 `data/uploads/`，均已被 Git 忽略。
- 使用通义模型时，问题文本和所选图片会发送给模型服务商处理。
- 不要上传身份证件、医疗影像、未成年人照片或无权处理的他人照片。
- 数据来源说明见 [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md)。
- 更多隐私边界见 [PRIVACY.md](PRIVACY.md)。

## 免责声明

本项目仅供软件工程学习、传统文化研究与娱乐体验，不构成医疗、心理、法律、投资、婚姻或其他专业意见，也不保证任何预测准确性。完整条款见 [DISCLAIMER.md](DISCLAIMER.md)。

## 贡献

提交 Issue 或 Pull Request 前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 和 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。安全问题请按照 [SECURITY.md](SECURITY.md) 私下报告，不要公开披露可利用细节。

## License

源代码以 [Apache License 2.0](LICENSE) 发布。传统典籍原文和第三方依赖分别遵循其适用的公版状态或许可证，详见 [NOTICE](NOTICE) 与数据来源说明。
