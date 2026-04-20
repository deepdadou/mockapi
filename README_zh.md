# 🛠️ MockAPI

> 智能 API Mock 服务器 - 根据 OpenAPI/Swagger 规范自动生成 Mock，支持动态响应

## ✨ 特性

- 📄 **OpenAPI 3.0 / Swagger 2.0** - 完美支持主流 API 规范
- 🚀 **零配置启动** - 一条命令即可启动 Mock 服务器
- 🎭 **动态场景切换** - 轻松切换成功/失败/慢速响应
- 📊 **Faker.js 集成** - 生成真实感数据
- 📋 **JSON Schema 支持** - 完整的 JSON Schema 类型支持
- ⚡ **响应延迟模拟** - 轻松测试网络延迟场景

## 📦 安装

```bash
npm install -g @mazhu/mockapi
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

| 命令 | 描述 |
|------|------|
| `mockapi init` | 从模板初始化 Mock 项目 |
| `mockapi start` | 启动 Mock 服务器 |
| `mockapi generate <spec>` | 从 OpenAPI 规范生成 Mock |
| `mockapi delay <ms>` | 设置响应延迟 |
| `mockapi scenario <name>` | 切换响应场景 |

## 🎭 场景模式

| 场景 | 描述 |
|------|------|
| `success` | 返回正常的成功响应 |
| `failure` | 返回模拟的错误响应 |
| `slow` | 添加模拟网络延迟 |

## 📄 许可证

MIT License

---

Made with ❤️ by [Mike Wang](https://github.com/deepdadou)
