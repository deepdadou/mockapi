"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startCommand = startCommand;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const chalk_1 = __importDefault(require("chalk"));
const openapi_parser_1 = require("../lib/openapi-parser");
const mock_generator_1 = require("../lib/mock-generator");
let currentDelay = 0;
let currentScenario = 'success';
async function startCommand(options) {
    const port = parseInt(options.port) || 3000;
    const app = (0, express_1.default)();
    // 中间件
    app.use((0, cors_1.default)());
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    // 请求日志中间件
    app.use((req, _res, next) => {
        const timestamp = new Date().toISOString();
        console.log(chalk_1.default.gray(`[${timestamp}] ${req.method} ${req.path}`));
        next();
    });
    // 加载 Mock 数据
    let mockData = null;
    let spec = null;
    const mockFilePath = path.resolve(options.file);
    if (fs.existsSync(mockFilePath)) {
        const ext = path.extname(mockFilePath).toLowerCase();
        if (ext === '.json') {
            mockData = JSON.parse(fs.readFileSync(mockFilePath, 'utf-8'));
        }
        else if (ext === '.yaml' || ext === '.yml') {
            try {
                spec = (0, openapi_parser_1.parseOpenAPISpec)(mockFilePath);
            }
            catch (err) {
                console.error(chalk_1.default.red(`❌ 解析 OpenAPI 规范失败: ${err}`));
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
            app[method](routePath, async (req, res) => {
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
                response = (0, mock_generator_1.applyScenario)(response, currentScenario);
                res.status(statusCode).json(response);
            });
        }
    }
    // 从 OpenAPI spec 加载路由
    if (spec?.paths) {
        for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
            for (const [method, operation] of Object.entries(pathItem)) {
                if (['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(method)) {
                    const expressMethod = method === 'delete' ? 'delete' : method;
                    app[expressMethod](apiPath, async (req, res) => {
                        // 应用延迟
                        const delay = currentDelay;
                        if (delay > 0) {
                            await new Promise(r => setTimeout(r, delay));
                        }
                        // 获取响应定义
                        const responses = operation.responses;
                        const successResponse = responses['200'] || responses['201'] || responses['default'];
                        const errorResponse = responses['400'] || responses['404'] || responses['500'];
                        let responseData;
                        let statusCode = 200;
                        // 根据场景选择响应
                        if (currentScenario === 'failure' && errorResponse) {
                            responseData = (0, mock_generator_1.generateMockData)(errorResponse.schema || { type: 'object', properties: { error: { type: 'string' } } });
                            statusCode = parseInt(Object.keys(responses).find(k => k.startsWith('4')) || '400') || 400;
                        }
                        else {
                            if (successResponse) {
                                statusCode = parseInt(Object.keys(responses).find(k => k.startsWith('2')) || '200') || 200;
                                responseData = successResponse.schema
                                    ? (0, mock_generator_1.generateMockData)(successResponse.schema)
                                    : { message: 'Success' };
                            }
                            else {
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
    app.get('/__health', (_req, res) => {
        res.json({
            status: 'ok',
            scenario: currentScenario,
            delay: currentDelay,
            timestamp: new Date().toISOString()
        });
    });
    // 场景切换端点
    app.post('/__scenario', (req, res) => {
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
    app.post('/__delay', (req, res) => {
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
        console.log(chalk_1.default.green.bold('\n🎉 Mock 服务器已启动!\n'));
        console.log(chalk_1.default.cyan('📍 本地地址: ') + chalk_1.default.white(`http://localhost:${port}`));
        console.log(chalk_1.default.cyan('🔍 健康检查: ') + chalk_1.default.white(`http://localhost:${port}/__health`));
        console.log(chalk_1.default.cyan('🎭 当前场景: ') + chalk_1.default.yellow(currentScenario));
        console.log(chalk_1.default.cyan('⏱️  响应延迟: ') + chalk_1.default.yellow(`${currentDelay}ms`));
        console.log('');
        if (mockData?.routes) {
            console.log(chalk_1.default.cyan('📋 已加载路由:'));
            for (const route of mockData.routes) {
                console.log(`  ${chalk_1.default.green(route.method?.toUpperCase() || 'GET')} ${route.path}`);
            }
        }
        if (spec?.paths) {
            console.log(chalk_1.default.cyan('📋 OpenAPI 路由:'));
            for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
                const methods = Object.keys(pathItem).filter(m => ['get', 'post', 'put', 'delete', 'patch'].includes(m));
                for (const m of methods) {
                    console.log(`  ${chalk_1.default.green(m.toUpperCase())} ${apiPath}`);
                }
            }
        }
        console.log(chalk_1.default.gray('\n按 Ctrl+C 停止服务器\n'));
    });
}
function processTemplates(obj) {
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
        const result = {};
        for (const [key, value] of Object.entries(obj)) {
            result[key] = processTemplates(value);
        }
        return result;
    }
    return obj;
}
// 简化的数据生成函数
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}
function generateEmail() {
    const names = ['john', 'jane', 'bob', 'alice', 'mike', 'emma'];
    const domains = ['example.com', 'test.com', 'demo.com'];
    const name = names[Math.floor(Math.random() * names.length)];
    const domain = domains[Math.floor(Math.random() * domains.length)];
    return `${name}${Math.floor(Math.random() * 100)}@${domain}`;
}
function generateFirstName() {
    const names = ['John', 'Jane', 'Bob', 'Alice', 'Mike', 'Emma', 'David', 'Sarah'];
    return names[Math.floor(Math.random() * names.length)];
}
function generateLastName() {
    const names = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Wilson'];
    return names[Math.floor(Math.random() * names.length)];
}
function generateFullName() {
    return `${generateFirstName()} ${generateLastName()}`;
}
function generatePrice() {
    return (Math.random() * 1000 + 10).toFixed(2);
}
function generateProduct() {
    const products = ['Laptop', 'Phone', 'Tablet', 'Watch', 'Headphones', 'Camera', 'Speaker'];
    const adj = ['Pro', 'Max', 'Plus', 'Ultra', 'Premium', 'Standard'];
    return `${adj[Math.floor(Math.random() * adj.length)]} ${products[Math.floor(Math.random() * products.length)]}`;
}
function generateDate() {
    const date = new Date();
    date.setDate(date.getDate() - Math.floor(Math.random() * 365));
    return date.toISOString().split('T')[0];
}
function generateDateTime() {
    return new Date().toISOString();
}
//# sourceMappingURL=start.js.map