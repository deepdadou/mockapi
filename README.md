# 🛠️ MockAPI

> 智能 API Mock 服务器 - 根据 OpenAPI/Swagger 规范自动生成 Mock，支持动态响应

[English](./README.md) | [中文](./README_zh.md)

## ✨ 特性

- 📄 **OpenAPI 3.0 / Swagger 2.0** - 完美支持主流 API 规范
- 🚀 **零配置启动** - 一条命令即可启动 Mock 服务器
- 🎭 **动态场景切换** - 轻松切换成功/失败/慢速响应
- 📊 **Faker.js 集成** - 生成真实感数据
- � schemas 支持 - 完整的 JSON Schema 类型支持
- ⚡ **响应延迟模拟** - 轻松测试网络延迟场景

## 📦 安装

```bash
npm install -g @mazhu/mockapi
```

或使用 npx：

```bash
npx @mazhu/mockapi init
```

## 🚀 快速开始

### 1. 初始化项目

```bash
mockapi init --name my-api
cd my-api
```

### 2. 启动 Mock 服务器

```bash
mockapi start
# 或指定端口
mockapi start --port 8080
```

### 3. 从 OpenAPI 规范生成 Mock

```bash
mockapi generate openapi.yaml -o mock.json
```

## 📚 命令

### `mockapi init`

从模板初始化一个新的 Mock 项目。

```bash
mockapi init --name my-project --output ./my-project
```

### `mockapi start`

启动 Mock 服务器。

```bash
mockapi start [options]

选项:
  -p, --port <port>    服务器端口 (默认: 3000)
  -f, --file <path>    Mock 数据文件路径 (默认: ./mock.json)
  --delay <ms>          全局响应延迟(毫秒)
```

### `mockapi generate`

从 OpenAPI 规范生成 Mock 数据。

```bash
mockapi generate <spec.yaml> [options]

参数:
  spec                  OpenAPI 规范文件路径

选项:
  -o, --output <path>  输出文件路径 (默认: ./mock.json)
  -f, --format <format> 输出格式 json/yaml (默认: json)
```

### `mockapi delay`

设置响应延迟模拟网络延迟。

```bash
mockapi delay <ms> [options]

参数:
  ms                   延迟时间(毫秒)

选项:
  -p, --port <port>    目标端口 (默认: 3000)
```

### `mockapi scenario`

切换响应场景。

```bash
mockapi scenario <name> [options]

参数:
  name                 场景名称 (success/failure/slow)

选项:
  -p, --port <port>    目标端口 (默认: 3000)
```

## 🎭 场景模式

| 场景 | 描述 |
|------|------|
| `success` | 返回正常的成功响应 |
| `failure` | 返回模拟的错误响应 (4xx/5xx) |
| `slow` | 添加模拟网络延迟 |

## 📝 示例

### 创建 OpenAPI 规范

```yaml
openapi: 3.0.0
info:
  title: 用户 API
  version: 1.0.0
paths:
  /users:
    get:
      summary: 获取用户列表
      responses:
        '200':
          description: 成功
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/User'
components:
  schemas:
    User:
      type: object
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        email:
          type: string
          format: email
```

### 启动并测试

```bash
# 启动服务器
mockapi start --port 3000

# 测试 API
curl http://localhost:3000/users

# 切换到失败场景
mockapi scenario failure

# 设置 2 秒延迟
mockapi delay 2000
```

## 🛠️ API 管理端点

服务器启动后提供以下管理端点：

- `GET /__health` - 健康检查
- `POST /__scenario` - 切换场景
- `POST /__delay` - 设置延迟

## 📁 项目结构

```
mock-project/
├── openapi.yaml     # OpenAPI 规范文件
├── mock.json        # Mock 数据文件
└── README.md        # 使用文档
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

---

Made with ❤️ by [Mike Wang](https://github.com/deepdadou)
