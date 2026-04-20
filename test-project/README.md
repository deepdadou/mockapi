# test-api

基于 mockapi 生成的 Mock 项目

## 使用方法

```bash
# 启动 Mock 服务器
mockapi start

# 或指定端口
mockapi start --port 8080

# 从 OpenAPI 规范生成 Mock
mockapi generate openapi.yaml

# 设置响应延迟
mockapi delay 1000

# 切换场景
mockapi scenario failure
```

## API 端点

- `GET /users` - 获取用户列表
- `POST /users` - 创建用户
- `GET /users/{id}` - 获取单个用户
- `PUT /users/{id}` - 更新用户
- `DELETE /users/{id}` - 删除用户
- `GET /products` - 获取产品列表

## 场景模式

- `success` - 正常响应
- `failure` - 错误响应
- `slow` - 慢速响应（带延迟）
