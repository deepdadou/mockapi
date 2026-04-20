import * as fs from 'fs';
import * as path from 'path';
import chalk from 'chalk';

export async function initCommand(options: { name: string; output: string }) {
  console.log(chalk.cyan('🚀 初始化 Mock 项目...'));
  
  const projectPath = path.resolve(options.output);
  const projectName = options.name;

  // 创建项目目录
  if (!fs.existsSync(projectPath)) {
    fs.mkdirSync(projectPath, { recursive: true });
  }

  // 生成示例 OpenAPI 规范
  const sampleSpec = {
    openapi: '3.0.0',
    info: {
      title: `${projectName} API`,
      version: '1.0.0',
      description: 'API Documentation'
    },
    paths: {
      '/users': {
        get: {
          summary: '获取用户列表',
          tags: ['Users'],
          responses: {
            '200': {
              description: '成功',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/User' }
                      },
                      total: { type: 'integer' }
                    }
                  }
                }
              }
            }
          }
        },
        post: {
          summary: '创建用户',
          tags: ['Users'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserInput' }
              }
            }
          },
          responses: {
            '201': {
              description: '创建成功',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
                }
              }
            }
          }
        }
      },
      '/users/{id}': {
        get: {
          summary: '获取单个用户',
          tags: ['Users'],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'string' }
            }
          ],
          responses: {
            '200': {
              description: '成功',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
                }
              }
            }
          }
        },
        put: {
          summary: '更新用户',
          tags: ['Users'],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'string' }
            }
          ],
          responses: {
            '200': {
              description: '更新成功',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
                }
              }
            }
          }
        },
        delete: {
          summary: '删除用户',
          tags: ['Users'],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'string' }
            }
          ],
          responses: {
            '204': {
              description: '删除成功'
            }
          }
        }
      },
      '/products': {
        get: {
          summary: '获取产品列表',
          tags: ['Products'],
          responses: {
            '200': {
              description: '成功',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Product' }
                  }
                }
              }
            }
          }
        }
      }
    },
    components: {
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', format: 'firstName' },
            email: { type: 'string', format: 'email' },
            age: { type: 'integer', minimum: 18, maximum: 100 },
            avatar: { type: 'string', format: 'avatar' },
            createdAt: { type: 'string', format: 'date-time' }
          },
          required: ['id', 'name', 'email']
        },
        UserInput: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            age: { type: 'integer' }
          },
          required: ['name', 'email']
        },
        Product: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            price: { type: 'number', format: 'price' },
            category: { type: 'string', enum: ['Electronics', 'Clothing', 'Books', 'Home'] },
            inStock: { type: 'boolean' }
          },
          required: ['id', 'name', 'price']
        }
      }
    }
  };

  // 写入文件
  fs.writeFileSync(
    path.join(projectPath, 'openapi.yaml'),
    require('js-yaml').dump(sampleSpec, { indent: 2 })
  );

  // 生成初始 mock.json
  const mockData = {
    _meta: {
      version: '1.0.0',
      generated: new Date().toISOString(),
      scenarios: ['success', 'failure', 'slow']
    },
    routes: [
      {
        path: '/users',
        method: 'GET',
        response: {
          data: [
            { id: '{{uuid}}', name: '{{firstName}}', email: '{{email}}' },
            { id: '{{uuid}}', name: '{{firstName}}', email: '{{email}}' }
          ],
          total: 2
        }
      },
      {
        path: '/products',
        method: 'GET',
        response: [
          { id: '{{uuid}}', name: '{{product}}', price: '{{price}}' }
        ]
      }
    ]
  };

  fs.writeFileSync(
    path.join(projectPath, 'mock.json'),
    JSON.stringify(mockData, null, 2)
  );

  // 生成 README.md
  const readme = `# ${projectName}

基于 mockapi 生成的 Mock 项目

## 使用方法

\`\`\`bash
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
\`\`\`

## API 端点

- \`GET /users\` - 获取用户列表
- \`POST /users\` - 创建用户
- \`GET /users/{id}\` - 获取单个用户
- \`PUT /users/{id}\` - 更新用户
- \`DELETE /users/{id}\` - 删除用户
- \`GET /products\` - 获取产品列表

## 场景模式

- \`success\` - 正常响应
- \`failure\` - 错误响应
- \`slow\` - 慢速响应（带延迟）
`;

  fs.writeFileSync(path.join(projectPath, 'README.md'), readme);

  console.log(chalk.green(`✅ 项目已初始化: ${projectPath}`));
  console.log(chalk.cyan('\n生成的文件:'));
  console.log(`  📄 openapi.yaml - OpenAPI 规范文件`);
  console.log(`  📄 mock.json - Mock 数据文件`);
  console.log(`  📄 README.md - 使用文档`);
  console.log(chalk.yellow('\n下一步:'));
  console.log(`  1. 编辑 openapi.yaml 定义你的 API`);
  console.log(`  2. 运行 ${chalk.cyan('mockapi start')} 启动 Mock 服务器`);
}
