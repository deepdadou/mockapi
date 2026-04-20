import * as fs from 'fs';
import * as path from 'path';
import chalk from 'chalk';
import * as yaml from 'js-yaml';
import { parseOpenAPISpec } from '../lib/openapi-parser';
import { generateMockFromSpec, generateRouteMock } from '../lib/mock-generator';

export async function generateCommand(
  specFile: string,
  options: { output: string; format: string }
) {
  console.log(chalk.cyan('⚡ 从 OpenAPI 规范生成 Mock 数据...\n'));

  try {
    // 解析 OpenAPI 规范
    const spec = parseOpenAPISpec(path.resolve(specFile));
    console.log(chalk.green(`✅ 成功解析 OpenAPI 规范: ${spec.info.title} v${spec.info.version}`));

    // 生成 Mock 数据
    const mockData: Record<string, any> = {
      _meta: {
        version: spec.info.version,
        title: spec.info.title,
        generated: new Date().toISOString(),
        specVersion: spec.openapi || spec.swagger
      },
      _routes: [],
      _schemas: {}
    };

    // 为每个路径和方法生成 Mock
    console.log(chalk.cyan('\n📋 生成路由 Mock:\n'));

    for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
      for (const [method, operation] of Object.entries(pathItem as any)) {
        if (['get', 'post', 'put', 'delete', 'patch'].includes(method)) {
          const op = operation as { summary?: string; description?: string };
          const routeMock = generateRouteMock(spec, apiPath, method);
          const routeInfo = {
            path: apiPath,
            method: method.toUpperCase(),
            summary: op.summary || '',
            description: op.description || '',
            mock: routeMock
          };
          mockData._routes.push(routeInfo);

          // 打印路由信息
          const statusColor = method === 'get' ? chalk.blue :
                             method === 'post' ? chalk.green :
                             method === 'put' ? chalk.yellow :
                             method === 'delete' ? chalk.red : chalk.gray;
          console.log(`  ${statusColor(method.toUpperCase().padEnd(6))} ${apiPath}`);
          if (op.summary) {
            console.log(chalk.gray(`    └─ ${op.summary}`));
          }
        }
      }
    }

    // 为每个 Schema 生成示例数据
    console.log(chalk.cyan('\n📦 生成 Schema 示例:\n'));

    if (spec.components?.schemas) {
      for (const [name, schema] of Object.entries(spec.components.schemas)) {
        const schemaMock = generateMockFromSpec(
          { ...spec, components: { schemas: { [name]: schema } } },
          {}
        );
        mockData._schemas[name] = schemaMock[name];
        console.log(`  ${chalk.green('●')} ${chalk.white(name)}`);
      }
    }

    // 生成完整的 Mock 数据（扁平化版本）
    mockData.mock = generateMockFromSpec(spec, {});

    // 输出文件
    const outputPath = path.resolve(options.output);
    const ext = path.extname(outputPath).toLowerCase();

    if (options.format === 'yaml' || ext === '.yaml' || ext === '.yml') {
      fs.writeFileSync(outputPath, yaml.dump(mockData, { indent: 2 }));
    } else {
      fs.writeFileSync(outputPath, JSON.stringify(mockData, null, 2));
    }

    console.log(chalk.green(`\n✅ Mock 数据已生成: ${outputPath}`));
    console.log(chalk.gray(`   共 ${mockData._routes.length} 个路由，${Object.keys(mockData._schemas).length} 个 Schema\n`));

  } catch (error) {
    console.error(chalk.red(`\n❌ 生成失败: ${error}`));
    process.exit(1);
  }
}
