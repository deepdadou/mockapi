import * as yaml from 'js-yaml';
import * as fs from 'fs';
import * as path from 'path';

export interface OpenAPISpec {
  openapi?: string;
  swagger?: string;
  info: {
    title: string;
    version: string;
    description?: string;
  };
  paths: Record<string, PathItem>;
  components?: {
    schemas?: Record<string, Schema>;
    responses?: Record<string, Response>;
  };
}

export interface PathItem {
  get?: Operation;
  post?: Operation;
  put?: Operation;
  delete?: Operation;
  patch?: Operation;
  options?: Operation;
  head?: Operation;
  parameters?: Parameter[];
}

export interface Operation {
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: Parameter[];
  requestBody?: RequestBody;
  responses: Record<string, Response>;
  tags?: string[];
}

export interface Parameter {
  name: string;
  in: 'query' | 'path' | 'header' | 'cookie';
  required?: boolean;
  schema?: Schema;
  description?: string;
}

export interface RequestBody {
  content?: Record<string, MediaType>;
  required?: boolean;
}

export interface MediaType {
  schema?: Schema;
}

export interface Response {
  description?: string;
  content?: Record<string, MediaType>;
  schema?: Schema;
}

export interface Schema {
  type?: string;
  format?: string;
  properties?: Record<string, Schema>;
  items?: Schema;
  enum?: any[];
  example?: any;
  default?: any;
  $ref?: string;
  required?: string[];
  nullable?: boolean;
  allOf?: Schema[];
  oneOf?: Schema[];
  anyOf?: Schema[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

export function parseOpenAPISpec(filePath: string): OpenAPISpec {
  const ext = path.extname(filePath).toLowerCase();
  const content = fs.readFileSync(filePath, 'utf-8');
  
  let spec: OpenAPISpec;
  
  if (ext === '.yaml' || ext === '.yml') {
    spec = yaml.load(content) as OpenAPISpec;
  } else if (ext === '.json') {
    spec = JSON.parse(content);
  } else {
    throw new Error(`不支持的文件格式: ${ext}，仅支持 .yaml, .yml, .json`);
  }

  // 验证基本结构
  if (!spec.paths) {
    throw new Error('Invalid OpenAPI spec: missing paths');
  }

  return spec;
}

export function getSchemaFromRef(spec: OpenAPISpec, ref: string): Schema | null {
  const match = ref.match(/^#\/components\/schemas\/(.+)$/);
  if (match && spec.components?.schemas) {
    return spec.components.schemas[match[1]] || null;
  }
  return null;
}

export function resolveSchema(spec: OpenAPISpec, schema: Schema): Schema {
  if (schema.$ref) {
    const resolved = getSchemaFromRef(spec, schema.$ref);
    return resolved ? resolveSchema(spec, resolved) : schema;
  }
  
  if (schema.allOf) {
    const merged: Schema = { type: 'object', properties: {} };
    for (const subSchema of schema.allOf) {
      const resolved = resolveSchema(spec, subSchema);
      if (resolved.properties) {
        Object.assign(merged.properties!, resolved.properties);
      }
      if (resolved.required) {
        merged.required = [...(merged.required || []), ...resolved.required];
      }
    }
    return merged;
  }

  if (schema.properties) {
    const resolved: Schema = { ...schema, properties: {} };
    for (const [key, prop] of Object.entries(schema.properties)) {
      resolved.properties![key] = resolveSchema(spec, prop);
    }
    return resolved;
  }

  if (schema.items) {
    return { ...schema, items: resolveSchema(spec, schema.items) };
  }

  return schema;
}

export function extractAllSchemas(spec: OpenAPISpec): Record<string, Schema> {
  const schemas: Record<string, Schema> = {};
  
  if (spec.components?.schemas) {
    for (const [name, schema] of Object.entries(spec.components.schemas)) {
      schemas[name] = resolveSchema(spec, schema);
    }
  }

  return schemas;
}
