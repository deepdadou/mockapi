"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.delayCommand = delayCommand;
const chalk_1 = __importDefault(require("chalk"));
async function delayCommand(ms, options) {
    const delayMs = parseInt(ms) || 0;
    const port = parseInt(options.port) || 3000;
    if (delayMs < 0) {
        console.error(chalk_1.default.red('❌ 延迟值必须大于等于 0'));
        process.exit(1);
    }
    console.log(chalk_1.default.cyan(`⏱️  设置响应延迟: ${delayMs}ms`));
    console.log(chalk_1.default.gray(`   目标服务器: http://localhost:${port}`));
    try {
        const response = await fetch(`http://localhost:${port}/__delay`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ ms: delayMs })
        });
        if (response.ok) {
            const result = await response.json();
            console.log(chalk_1.default.green(`\n✅ 延迟设置成功: ${result.delay}ms`));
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
//# sourceMappingURL=delay.js.map