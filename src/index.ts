#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { initCommand } from './commands/init';
import { startCommand } from './commands/start';
import { generateCommand } from './commands/generate';
import { delayCommand } from './commands/delay';
import { scenarioCommand } from './commands/scenario';

const program = new Command();

program
  .name('mockapi')
  .description('🛠️ 智能 API Mock 服务器 - 根据 OpenAPI/Swagger 规范自动生成 Mock')
  .version('1.0.0');

program
  .command('init')
  .description('📁 从 OpenAPI spec 生成 Mock 项目')
  .option('-n, --name <name>', '项目名称', 'mock-project')
  .option('-o, --output <path>', '输出目录', './mock-project')
  .action(initCommand);

program
  .command('start')
  .description('🚀 启动 Mock 服务器')
  .option('-p, --port <port>', '服务器端口', '3000')
  .option('-f, --file <path>', 'Mock 数据文件路径', './mock.json')
  .option('--delay <ms>', '全局响应延迟(毫秒)')
  .action(startCommand);

program
  .command('generate <spec>')
  .description('⚡ 从 OpenAPI 规范生成 Mock 数据')
  .option('-o, --output <path>', '输出文件路径', './mock.json')
  .option('-f, --format <format>', '输出格式 (json/yaml)', 'json')
  .action(generateCommand);

program
  .command('delay <ms>')
  .description('⏱️ 设置响应延迟模拟网络延迟')
  .option('-p, --port <port>', '目标端口', '3000')
  .action(delayCommand);

program
  .command('scenario <name>')
  .description('🎭 切换响应场景 (success/failure/slow)')
  .option('-p, --port <port>', '目标端口', '3000')
  .action(scenarioCommand);

program.on('command:*', () => {
  console.error(chalk.red(`❌ 无效命令: ${program.args.join(' ')}`));
  console.log(`运行 ${chalk.cyan('mockapi --help')} 查看所有可用命令`);
  process.exit(1);
});

program.parse(process.argv);

if (!process.argv.slice(2).length) {
  program.outputHelp();
}
