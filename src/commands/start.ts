import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import * as fs from 'fs';
import * as path from 'path';
import chalk from 'chalk';
import { parseOpenAPISpec } from '../lib/openapi-parser';
import { generateMockData, applyScenario } from '../lib/mock-generator';

export interface ServerConfig {
  port: string;
  file: string;
  delay?: number;
  scenario?: string;
}

let currentDelay = 0;
let currentScenario: 'success' | 'failure' | 'slow' = 'success';

export async function startCommand(options: { port: string; file: string; delay?: string }) {
  const port = parseInt(options.port) || 3000;
  const app: Express = express();

  // 中间件
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // 请求日志中间件
  app.use((req: Request, _res: Response, next: NextFunction) => {
    const timestamp = new Date().toISOString();
    console.log(chalk.gray(`[${timestamp}] ${req.method} ${req.path}`));
    next();
  });

  // 加载 Mock 数据
  let mockData: any = null;
  let spec: any = null;

  const mockFilePath = path.resolve(options.file);
  if (fs.existsSync(mockFilePath)) {
    const ext = path.extname(mockFilePath).toLowerCase();
    if (ext === '.json') {
      mockData = JSON.parse(fs.readFileSync(mockFilePath, 'utf-8'));
    } else if (ext === '.yaml' || ext === '.yml') {
      try {
        spec = parseOpenAPISpec(mockFilePath);
      } catch (err) {
        console.error(chalk.red(`❌ 解析 OpenAPI 规范失败: ${err}`));
      }
    }
  }

  // 从 mock.json 加载路由
  if (mockData?.routes) {
    for (const route of mockData.routes) {
      const routePath = route.path;
      const method = (route.method || 'get').toLowerCase();
      const responseData = route.response;
      const statusCode = route.status || 200;

      (app as any)[method](routePath, async (req: Request, res: Response) => {
        // 应用延迟
        const delay = currentDelay || route.delay || 0;
        if (delay > 0) {
          await new Promise(r => setTimeout(r, delay));
        }

        // 处理动态数据
        let response = typeof responseData === 'function'
          ? responseData(req)
          : JSON.parse(JSON.stringify(responseData)); // 深拷贝

        // 处理模板变量
        response = processTemplates(response);

        // 应用场景
        response = applyScenario(response, currentScenario);

        res.status(statusCode).json(response);
      });
    }
  }

  // 从 OpenAPI spec 加载路由
  if (spec?.paths) {
    for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
      for (const [method, operation] of Object.entries(pathItem as any)) {
        if (['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(method)) {
          const expressMethod = method === 'delete' ? 'delete' : method;

          (app as any)[expressMethod](apiPath, async (req: Request, res: Response) => {
            // 应用延迟
            const delay = currentDelay;
            if (delay > 0) {
              await new Promise(r => setTimeout(r, delay));
            }

            // 获取响应定义
            const responses = (operation as any).responses;
            const successResponse = responses['200'] || responses['201'] || responses['default'];
            const errorResponse = responses['400'] || responses['404'] || responses['500'];

            let responseData: any;
            let statusCode = 200;

            // 根据场景选择响应
            if (currentScenario === 'failure' && errorResponse) {
              responseData = generateMockData(errorResponse.schema || { type: 'object', properties: { error: { type: 'string' } } });
              statusCode = parseInt(Object.keys(responses).find(k => k.startsWith('4')) || '400') || 400;
            } else {
              if (successResponse) {
                statusCode = parseInt(Object.keys(responses).find(k => k.startsWith('2')) || '200') || 200;
                responseData = successResponse.schema
                  ? generateMockData(successResponse.schema)
                  : { message: 'Success' };
              } else {
                responseData = { message: 'No response defined' };
              }
            }

            // 应用慢速场景
            if (currentScenario === 'slow') {
              responseData._meta = {
                simulatedDelay: true,
                scenario: 'slow',
                timestamp: new Date().toISOString()
              };
            }

            res.status(statusCode).json(responseData);
          });
        }
      }
    }
  }

  // 健康检查端点
  app.get('/__health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      scenario: currentScenario,
      delay: currentDelay,
      timestamp: new Date().toISOString()
    });
  });

  // 场景切换端点
  app.post('/__scenario', (req: Request, res: Response) => {
    const { scenario, delay } = req.body;
    if (scenario) {
      currentScenario = scenario;
    }
    if (typeof delay === 'number') {
      currentDelay = delay;
    }
    res.json({
      success: true,
      scenario: currentScenario,
      delay: currentDelay
    });
  });

  // 延迟设置端点
  app.post('/__delay', (req: Request, res: Response) => {
    const { ms } = req.body;
    if (typeof ms === 'number') {
      currentDelay = ms;
    }
    res.json({
      success: true,
      delay: currentDelay
    });
  });

  // 启动服务器
  app.listen(port, () => {
    console.log(chalk.green.bold('\n🎉 Mock 服务器已启动!\n'));
    console.log(chalk.cyan('📍 本地地址: ') + chalk.white(`http://localhost:${port}`));
    console.log(chalk.cyan('🔍 健康检查: ') + chalk.white(`http://localhost:${port}/__health`));
    console.log(chalk.cyan('🎭 当前场景: ') + chalk.yellow(currentScenario));
    console.log(chalk.cyan('⏱️  响应延迟: ') + chalk.yellow(`${currentDelay}ms`));
    console.log('');

    if (mockData?.routes) {
      console.log(chalk.cyan('📋 已加载路由:'));
      for (const route of mockData.routes) {
        console.log(`  ${chalk.green(route.method?.toUpperCase() || 'GET')} ${route.path}`);
      }
    }

    if (spec?.paths) {
      console.log(chalk.cyan('📋 OpenAPI 路由:'));
      for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
        const methods = Object.keys(pathItem as Record<string, unknown>).filter(m =>
          ['get', 'post', 'put', 'delete', 'patch'].includes(m)
        );
        for (const m of methods) {
          console.log(`  ${chalk.green(m.toUpperCase())} ${apiPath}`);
        }
      }
    }

    console.log(chalk.gray('\n按 Ctrl+C 停止服务器\n'));
  });
}

function processTemplates(obj: any): any {
  if (typeof obj === 'string') {
    // 简单的模板替换
    return obj
      .replace(/\{\{uuid\}\}/g, generateUUID())
      .replace(/\{\{email\}\}/g, generateEmail())
      .replace(/\{\{firstName\}\}/g, generateFirstName())
      .replace(/\{\{lastName\}\}/g, generateLastName())
      .replace(/\{\{fullName\}\}/g, generateFullName())
      .replace(/\{\{price\}\}/g, generatePrice())
      .replace(/\{\{product\}\}/g, generateProduct())
      .replace(/\{\{date\}\}/g, generateDate())
      .replace(/\{\{datetime\}\}/g, generateDateTime())
      .replace(/\{\{now\}\}/g, new Date().toISOString());
  }

  if (Array.isArray(obj)) {
    return obj.map(item => processTemplates(item));
  }

  if (obj && typeof obj === 'object') {
    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = processTemplates(value);
    }
    return result;
  }

  return obj;
}

// 简化的数据生成函数
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function generateEmail(): string {
  const names = ['john', 'jane', 'bob', 'alice', 'mike', 'emma'];
  const domains = ['example.com', 'test.com', 'demo.com'];
  const name = names[Math.floor(Math.random() * names.length)];
  const domain = domains[Math.floor(Math.random() * domains.length)];
  return `${name}${Math.floor(Math.random() * 100)}@${domain}`;
}

function generateFirstName(): string {
  const names = ['John', 'Jane', 'Bob', 'Alice', 'Mike', 'Emma', 'David', 'Sarah'];
  return names[Math.floor(Math.random() * names.length)];
}

function generateLastName(): string {
  const names = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Wilson'];
  return names[Math.floor(Math.random() * names.length)];
}

function generateFullName(): string {
  return `${generateFirstName()} ${generateLastName()}`;
}

function generatePrice(): string {
  return (Math.random() * 1000 + 10).toFixed(2);
}

function generateProduct(): string {
  const products = ['Laptop', 'Phone', 'Tablet', 'Watch', 'Headphones', 'Camera', 'Speaker'];
  const adj = ['Pro', 'Max', 'Plus', 'Ultra', 'Premium', 'Standard'];
  return `${adj[Math.floor(Math.random() * adj.length)]} ${products[Math.floor(Math.random() * products.length)]}`;
}

function generateDate(): string {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * 365));
  return date.toISOString().split('T')[0];
}

function generateDateTime(): string {
  return new Date().toISOString();
}
