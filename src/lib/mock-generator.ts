import { faker } from '@faker-js/faker';
import { Schema, OpenAPISpec, resolveSchema } from './openapi-parser';

export interface MockOptions {
  delay?: number;
  scenario?: 'success' | 'failure' | 'slow';
  locale?: string;
}

const typeGenerators: Record<string, () => any> = {
  string: () => {
    const formats = [
      'uuid', 'firstName', 'lastName', 'fullName', 'email',
      'phoneNumber', 'address', 'city', 'country', 'company',
      'jobTitle', 'lorem.paragraph', 'url', 'imageUrl'
    ];
    const format = faker.helpers.arrayElement(formats);
    return (faker as any).helpers.slugify(faker as any).replace(/-/g, '') || faker.word.sample();
  },
  integer: () => faker.number.int({ min: 1, max: 1000 }),
  number: () => faker.number.float({ min: 0, max: 1000, fractionDigits: 2 }),
  boolean: () => faker.datatype.boolean(),
  array: () => [faker.word.sample(), faker.word.sample()],
  object: () => ({ key: faker.word.sample() }),
};

function generateFromFormat(format?: string): any {
  if (!format) return faker.word.sample();

  switch (format) {
    case 'uuid':
      return faker.string.uuid();
    case 'date':
      return faker.date.past().toISOString().split('T')[0];
    case 'date-time':
    case 'dateTime':
      return faker.date.recent().toISOString();
    case 'email':
      return faker.internet.email();
    case 'uri':
    case 'url':
      return faker.internet.url();
    case 'ipv4':
      return faker.internet.ip();
    case 'ipv6':
      return faker.internet.ipv6();
    case 'phone':
    case 'phone-number':
      return faker.phone.number();
    case 'firstName':
      return faker.person.firstName();
    case 'lastName':
      return faker.person.lastName();
    case 'fullName':
      return faker.person.fullName();
    case 'jobTitle':
      return faker.person.jobTitle();
    case 'company':
      return faker.company.name();
    case 'address':
      return faker.location.streetAddress();
    case 'city':
      return faker.location.city();
    case 'country':
      return faker.location.country();
    case 'zipCode':
      return faker.location.zipCode();
    case 'latitude':
      return faker.location.latitude();
    case 'longitude':
      return faker.location.longitude();
    case 'color':
      return faker.internet.color();
    case 'avatar':
      return faker.image.avatar();
    case 'image':
      return faker.image.url();
    case 'url':
      return faker.internet.url();
    case 'paragraph':
      return faker.lorem.paragraph();
    case 'sentence':
      return faker.lorem.sentence();
    case 'word':
      return faker.word.sample();
    case 'words':
      return faker.lorem.words(5);
    case 'slug':
      return faker.helpers.slugify(faker.word.sample());
    case 'hex-color':
      return faker.color.rgb();
    case 'binary':
    case 'base64':
      return faker.string.alphanumeric(20);
    case 'password':
      return faker.internet.password();
    case 'bank-account':
      return faker.finance.iban();
    case 'credit-card':
      return faker.finance.creditCardNumber();
    case 'currency':
      return faker.finance.currencyCode();
    case 'price':
      return faker.commerce.price();
    case 'product':
      return faker.commerce.productName();
    case 'department':
      return faker.commerce.department();
    case 'color':
      return faker.commerce.productAdjective() + ' ' + faker.commerce.productMaterial();
    default:
      return faker.word.sample();
  }
}

export function generateMockData(schema: Schema, options: MockOptions = {}): any {
  // 如果有 example，优先使用
  if (schema.example !== undefined) {
    return schema.example;
  }

  // 如果有 enum，随机选一个
  if (schema.enum && schema.enum.length > 0) {
    return faker.helpers.arrayElement(schema.enum);
  }

  const type = schema.type;

  // 根据 format 生成
  if (schema.format) {
    return generateFromFormat(schema.format);
  }

  // 根据 type 生成
  switch (type) {
    case 'string':
      return generateFromFormat(schema.format);

    case 'integer':
    case 'number':
      if (schema.minimum !== undefined && schema.maximum !== undefined) {
        return faker.number.int({ min: schema.minimum, max: schema.maximum });
      }
      if (schema.minimum !== undefined) {
        return faker.number.int({ min: schema.minimum, max: schema.minimum + 1000 });
      }
      if (schema.maximum !== undefined) {
        return faker.number.int({ min: Math.max(0, schema.maximum - 1000), max: schema.maximum });
      }
      return type === 'integer'
        ? faker.number.int({ min: 1, max: 1000 })
        : faker.number.float({ min: 0, max: 1000, fractionDigits: 2 });

    case 'boolean':
      return faker.datatype.boolean();

    case 'array':
      if (schema.items) {
        const count = faker.number.int({ min: 1, max: 3 });
        return Array.from({ length: count }, () => generateMockData(schema.items!, options));
      }
      return [faker.word.sample()];

    case 'object':
      if (schema.properties) {
        const obj: Record<string, any> = {};
        for (const [key, prop] of Object.entries(schema.properties)) {
          // 检查是否 required
          if (!schema.required || schema.required.includes(key)) {
            obj[key] = generateMockData(prop, options);
          }
        }
        return obj;
      }
      return {};

    default:
      return faker.word.sample();
  }
}

export function generateMockFromSpec(spec: OpenAPISpec, options: MockOptions = {}): Record<string, any> {
  const mockData: Record<string, any> = {};
  const schemas = spec.components?.schemas || {};

  for (const [name, schema] of Object.entries(schemas)) {
    mockData[name] = generateMockData(schema, options);
  }

  return mockData;
}

export function generateRouteMock(
  spec: OpenAPISpec,
  path: string,
  method: string,
  options: MockOptions = {}
): any {
  const pathItem = spec.paths[path];
  if (!pathItem) return null;

  const operation = (pathItem as any)[method.toLowerCase()] as any;
  if (!operation) return null;

  // 尝试从 responses 中获取 schema
  const responses = operation.responses;
  if (!responses) return null;

  // 优先 200 响应
  const successResponse = responses['200'] || responses['201'] || responses['default'];
  if (!successResponse) return null;

  let schema = successResponse.schema;
  if (!schema && successResponse.content?.['application/json']?.schema) {
    schema = successResponse.content['application/json'].schema;
  }

  if (schema) {
    return generateMockData(resolveSchema(spec, schema), options);
  }

  return { message: 'Mock data generated' };
}

export function applyScenario(
  data: any,
  scenario: 'success' | 'failure' | 'slow'
): any {
  switch (scenario) {
    case 'failure':
      return {
        error: true,
        message: 'Mock error response',
        code: faker.number.int({ min: 400, max: 599 }),
        timestamp: new Date().toISOString()
      };
    case 'slow':
      return {
        ...data,
        _meta: {
          simulatedDelay: true,
          timestamp: new Date().toISOString()
        }
      };
    case 'success':
    default:
      return data;
  }
}
