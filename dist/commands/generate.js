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
exports.generateCommand = generateCommand;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const chalk_1 = __importDefault(require("chalk"));
const yaml = __importStar(require("js-yaml"));
const openapi_parser_1 = require("../lib/openapi-parser");
const mock_generator_1 = require("../lib/mock-generator");
async function generateCommand(specFile, options) {
    console.log(chalk_1.default.cyan('⚡ 从 OpenAPI 规范生成 Mock 数据...\n'));
    try {
        // 解析 OpenAPI 规范
        const spec = (0, openapi_parser_1.parseOpenAPISpec)(path.resolve(specFile));
        console.log(chalk_1.default.green(`✅ 成功解析 OpenAPI 规范: ${spec.info.title} v${spec.info.version}`));
        // 生成 Mock 数据
        const mockData = {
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
        console.log(chalk_1.default.cyan('\n📋 生成路由 Mock:\n'));
        for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
            for (const [method, operation] of Object.entries(pathItem)) {
                if (['get', 'post', 'put', 'delete', 'patch'].includes(method)) {
                    const op = operation;
                    const routeMock = (0, mock_generator_1.generateRouteMock)(spec, apiPath, method);
                    const routeInfo = {
                        path: apiPath,
                        method: method.toUpperCase(),
                        summary: op.summary || '',
                        description: op.description || '',
                        mock: routeMock
                    };
                    mockData._routes.push(routeInfo);
                    // 打印路由信息
                    const statusColor = method === 'get' ? chalk_1.default.blue :
                        method === 'post' ? chalk_1.default.green :
                            method === 'put' ? chalk_1.default.yellow :
                                method === 'delete' ? chalk_1.default.red : chalk_1.default.gray;
                    console.log(`  ${statusColor(method.toUpperCase().padEnd(6))} ${apiPath}`);
                    if (op.summary) {
                        console.log(chalk_1.default.gray(`    └─ ${op.summary}`));
                    }
                }
            }
        }
        // 为每个 Schema 生成示例数据
        console.log(chalk_1.default.cyan('\n📦 生成 Schema 示例:\n'));
        if (spec.components?.schemas) {
            for (const [name, schema] of Object.entries(spec.components.schemas)) {
                const schemaMock = (0, mock_generator_1.generateMockFromSpec)({ ...spec, components: { schemas: { [name]: schema } } }, {});
                mockData._schemas[name] = schemaMock[name];
                console.log(`  ${chalk_1.default.green('●')} ${chalk_1.default.white(name)}`);
            }
        }
        // 生成完整的 Mock 数据（扁平化版本）
        mockData.mock = (0, mock_generator_1.generateMockFromSpec)(spec, {});
        // 输出文件
        const outputPath = path.resolve(options.output);
        const ext = path.extname(outputPath).toLowerCase();
        if (options.format === 'yaml' || ext === '.yaml' || ext === '.yml') {
            fs.writeFileSync(outputPath, yaml.dump(mockData, { indent: 2 }));
        }
        else {
            fs.writeFileSync(outputPath, JSON.stringify(mockData, null, 2));
        }
        console.log(chalk_1.default.green(`\n✅ Mock 数据已生成: ${outputPath}`));
        console.log(chalk_1.default.gray(`   共 ${mockData._routes.length} 个路由，${Object.keys(mockData._schemas).length} 个 Schema\n`));
    }
    catch (error) {
        console.error(chalk_1.default.red(`\n❌ 生成失败: ${error}`));
        process.exit(1);
    }
}
//# sourceMappingURL=generate.js.map