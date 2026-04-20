import chalk from 'chalk';

export async function delayCommand(ms: string, options: { port: string }) {
  const delayMs = parseInt(ms) || 0;
  const port = parseInt(options.port) || 3000;

  if (delayMs < 0) {
    console.error(chalk.red('❌ 延迟值必须大于等于 0'));
    process.exit(1);
  }

  console.log(chalk.cyan(`⏱️  设置响应延迟: ${delayMs}ms`));
  console.log(chalk.gray(`   目标服务器: http://localhost:${port}`));

  try {
    const response = await fetch(`http://localhost:${port}/__delay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ms: delayMs })
    });

    if (response.ok) {
      const result = await response.json() as { delay: number };
      console.log(chalk.green(`\n✅ 延迟设置成功: ${result.delay}ms`));
    } else {
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    console.error(chalk.red(`\n❌ 无法连接到 Mock 服务器 (http://localhost:${port})`));
    console.log(chalk.yellow('\n💡 提示: 请先运行 mockapi start 启动服务器'));
    process.exit(1);
  }
}
