import { Schema, OpenAPISpec } from './openapi-parser';
export interface MockOptions {
    delay?: number;
    scenario?: 'success' | 'failure' | 'slow';
    locale?: string;
}
export declare function generateMockData(schema: Schema, options?: MockOptions): any;
export declare function generateMockFromSpec(spec: OpenAPISpec, options?: MockOptions): Record<string, any>;
export declare function generateRouteMock(spec: OpenAPISpec, path: string, method: string, options?: MockOptions): any;
export declare function applyScenario(data: any, scenario: 'success' | 'failure' | 'slow'): any;
//# sourceMappingURL=mock-generator.d.ts.map