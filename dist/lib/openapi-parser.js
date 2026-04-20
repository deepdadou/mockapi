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
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseOpenAPISpec = parseOpenAPISpec;
exports.getSchemaFromRef = getSchemaFromRef;
exports.resolveSchema = resolveSchema;
exports.extractAllSchemas = extractAllSchemas;
const yaml = __importStar(require("js-yaml"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function parseOpenAPISpec(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const content = fs.readFileSync(filePath, 'utf-8');
    let spec;
    if (ext === '.yaml' || ext === '.yml') {
        spec = yaml.load(content);
    }
    else if (ext === '.json') {
        spec = JSON.parse(content);
    }
    else {
        throw new Error(`不支持的文件格式: ${ext}，仅支持 .yaml, .yml, .json`);
    }
    // 验证基本结构
    if (!spec.paths) {
        throw new Error('Invalid OpenAPI spec: missing paths');
    }
    return spec;
}
function getSchemaFromRef(spec, ref) {
    const match = ref.match(/^#\/components\/schemas\/(.+)$/);
    if (match && spec.components?.schemas) {
        return spec.components.schemas[match[1]] || null;
    }
    return null;
}
function resolveSchema(spec, schema) {
    if (schema.$ref) {
        const resolved = getSchemaFromRef(spec, schema.$ref);
        return resolved ? resolveSchema(spec, resolved) : schema;
    }
    if (schema.allOf) {
        const merged = { type: 'object', properties: {} };
        for (const subSchema of schema.allOf) {
            const resolved = resolveSchema(spec, subSchema);
            if (resolved.properties) {
                Object.assign(merged.properties, resolved.properties);
            }
            if (resolved.required) {
                merged.required = [...(merged.required || []), ...resolved.required];
            }
        }
        return merged;
    }
    if (schema.properties) {
        const resolved = { ...schema, properties: {} };
        for (const [key, prop] of Object.entries(schema.properties)) {
            resolved.properties[key] = resolveSchema(spec, prop);
        }
        return resolved;
    }
    if (schema.items) {
        return { ...schema, items: resolveSchema(spec, schema.items) };
    }
    return schema;
}
function extractAllSchemas(spec) {
    const schemas = {};
    if (spec.components?.schemas) {
        for (const [name, schema] of Object.entries(spec.components.schemas)) {
            schemas[name] = resolveSchema(spec, schema);
        }
    }
    return schemas;
}
//# sourceMappingURL=openapi-parser.js.map