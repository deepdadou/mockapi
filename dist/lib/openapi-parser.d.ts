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
export declare function parseOpenAPISpec(filePath: string): OpenAPISpec;
export declare function getSchemaFromRef(spec: OpenAPISpec, ref: string): Schema | null;
export declare function resolveSchema(spec: OpenAPISpec, schema: Schema): Schema;
export declare function extractAllSchemas(spec: OpenAPISpec): Record<string, Schema>;
//# sourceMappingURL=openapi-parser.d.ts.map