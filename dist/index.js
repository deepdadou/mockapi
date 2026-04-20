#!/usr/bin/env node
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const chalk_1 = __importDefault(require("chalk"));
const init_1 = require("./commands/init");
const start_1 = require("./commands/start");
const generate_1 = require("./commands/generate");
const delay_1 = require("./commands/delay");
const scenario_1 = require("./commands/scenario");
const program = new commander_1.Command();
program
    .name('mockapi')
    .description('🛠️ 智能 API Mock 服务器 - 根据 OpenAPI/Swagger 规范自动生成 Mock')
    .version('1.0.0');
program
    .command('init')
    .description('📁 从 OpenAPI spec 生成 Mock 项目')
    .option('-n, --name <name>', '项目名称', 'mock-project')
    .option('-o, --output <path>', '输出目录', './mock-project')
    .action(init_1.initCommand);
program
    .command('start')
    .description('🚀 启动 Mock 服务器')
    .option('-p, --port <port>', '服务器端口', '3000')
    .option('-f, --file <path>', 'Mock 数据文件路径', './mock.json')
    .option('--delay <ms>', '全局响应延迟(毫秒)')
    .action(start_1.startCommand);
program
    .command('generate <spec>')
    .description('⚡ 从 OpenAPI 规范生成 Mock 数据')
    .option('-o, --output <path>', '输出文件路径', './mock.json')
    .option('-f, --format <format>', '输出格式 (json/yaml)', 'json')
    .action(generate_1.generateCommand);
program
    .command('delay <ms>')
    .description('⏱️ 设置响应延迟模拟网络延迟')
    .option('-p, --port <port>', '目标端口', '3000')
    .action(delay_1.delayCommand);
program
    .command('scenario <name>')
    .description('🎭 切换响应场景 (success/failure/slow)')
    .option('-p, --port <port>', '目标端口', '3000')
    .action(scenario_1.scenarioCommand);
program.on('command:*', () => {
    console.error(chalk_1.default.red(`❌ 无效命令: ${program.args.join(' ')}`));
    console.log(`运行 ${chalk_1.default.cyan('mockapi --help')} 查看所有可用命令`);
    process.exit(1);
});
program.parse(process.argv);
if (!process.argv.slice(2).length) {
    program.outputHelp();
}
//# sourceMappingURL=index.js.map