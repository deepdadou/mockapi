"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.scenarioCommand = scenarioCommand;
const chalk_1 = __importDefault(require("chalk"));
const VALID_SCENARIOS = ['success', 'failure', 'slow'];
async function scenarioCommand(name, options) {
    const scenario = name.toLowerCase();
    const port = parseInt(options.port) || 3000;
    if (!VALID_SCENARIOS.includes(scenario)) {
        console.error(chalk_1.default.red(`❌ 无效的场景: ${name}`));
        console.log(chalk_1.default.yellow(`   可用场景: ${VALID_SCENARIOS.join(', ')}`));
        process.exit(1);
    }
    console.log(chalk_1.default.cyan(`🎭 切换响应场景: ${scenario}`));
    console.log(chalk_1.default.gray(`   目标服务器: http://localhost:${port}`));
    try {
        const response = await fetch(`http://localhost:${port}/__scenario`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ scenario })
        });
        if (response.ok) {
            const result = await response.json();
            console.log(chalk_1.default.green(`\n✅ 场景切换成功: ${result.scenario}`));
            // 显示场景说明
            switch (scenario) {
                case 'success':
                    console.log(chalk_1.default.green('   ✓ 返回正常的成功响应'));
                    break;
                case 'failure':
                    console.log(chalk_1.default.red('   ✗ 返回模拟的错误响应 (4xx/5xx)'));
                    break;
                case 'slow':
                    console.log(chalk_1.default.yellow('   ◐ 添加模拟网络延迟'));
                    break;
            }
        }
        else {
            throw new Error(`HTTP ${response.status}`);
        }
    }
    catch (error) {
        console.error(chalk_1.default.red(`\n❌ 无法连接到 Mock 服务器 (http://localhost:${port})`));
        console.log(chalk_1.default.yellow('\n💡 提示: 请先运行 mockapi start 启动服务器'));
        process.exit(1);
    }
}
//# sourceMappingURL=scenario.js.map