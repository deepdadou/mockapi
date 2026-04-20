"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateMockData = generateMockData;
exports.generateMockFromSpec = generateMockFromSpec;
exports.generateRouteMock = generateRouteMock;
exports.applyScenario = applyScenario;
const faker_1 = require("@faker-js/faker");
const openapi_parser_1 = require("./openapi-parser");
const typeGenerators = {
    string: () => {
        const formats = [
            'uuid', 'firstName', 'lastName', 'fullName', 'email',
            'phoneNumber', 'address', 'city', 'country', 'company',
            'jobTitle', 'lorem.paragraph', 'url', 'imageUrl'
        ];
        const format = faker_1.faker.helpers.arrayElement(formats);
        return faker_1.faker.helpers.slugify(faker_1.faker).replace(/-/g, '') || faker_1.faker.word.sample();
    },
    integer: () => faker_1.faker.number.int({ min: 1, max: 1000 }),
    number: () => faker_1.faker.number.float({ min: 0, max: 1000, fractionDigits: 2 }),
    boolean: () => faker_1.faker.datatype.boolean(),
    array: () => [faker_1.faker.word.sample(), faker_1.faker.word.sample()],
    object: () => ({ key: faker_1.faker.word.sample() }),
};
function generateFromFormat(format) {
    if (!format)
        return faker_1.faker.word.sample();
    switch (format) {
        case 'uuid':
            return faker_1.faker.string.uuid();
        case 'date':
            return faker_1.faker.date.past().toISOString().split('T')[0];
        case 'date-time':
        case 'dateTime':
            return faker_1.faker.date.recent().toISOString();
        case 'email':
            return faker_1.faker.internet.email();
        case 'uri':
        case 'url':
            return faker_1.faker.internet.url();
        case 'ipv4':
            return faker_1.faker.internet.ip();
        case 'ipv6':
            return faker_1.faker.internet.ipv6();
        case 'phone':
        case 'phone-number':
            return faker_1.faker.phone.number();
        case 'firstName':
            return faker_1.faker.person.firstName();
        case 'lastName':
            return faker_1.faker.person.lastName();
        case 'fullName':
            return faker_1.faker.person.fullName();
        case 'jobTitle':
            return faker_1.faker.person.jobTitle();
        case 'company':
            return faker_1.faker.company.name();
        case 'address':
            return faker_1.faker.location.streetAddress();
        case 'city':
            return faker_1.faker.location.city();
        case 'country':
            return faker_1.faker.location.country();
        case 'zipCode':
            return faker_1.faker.location.zipCode();
        case 'latitude':
            return faker_1.faker.location.latitude();
        case 'longitude':
            return faker_1.faker.location.longitude();
        case 'color':
            return faker_1.faker.internet.color();
        case 'avatar':
            return faker_1.faker.image.avatar();
        case 'image':
            return faker_1.faker.image.url();
        case 'url':
            return faker_1.faker.internet.url();
        case 'paragraph':
            return faker_1.faker.lorem.paragraph();
        case 'sentence':
            return faker_1.faker.lorem.sentence();
        case 'word':
            return faker_1.faker.word.sample();
        case 'words':
            return faker_1.faker.lorem.words(5);
        case 'slug':
            return faker_1.faker.helpers.slugify(faker_1.faker.word.sample());
        case 'hex-color':
            return faker_1.faker.color.rgb();
        case 'binary':
        case 'base64':
            return faker_1.faker.string.alphanumeric(20);
        case 'password':
            return faker_1.faker.internet.password();
        case 'bank-account':
            return faker_1.faker.finance.iban();
        case 'credit-card':
            return faker_1.faker.finance.creditCardNumber();
        case 'currency':
            return faker_1.faker.finance.currencyCode();
        case 'price':
            return faker_1.faker.commerce.price();
        case 'product':
            return faker_1.faker.commerce.productName();
        case 'department':
            return faker_1.faker.commerce.department();
        case 'color':
            return faker_1.faker.commerce.productAdjective() + ' ' + faker_1.faker.commerce.productMaterial();
        default:
            return faker_1.faker.word.sample();
    }
}
function generateMockData(schema, options = {}) {
    // 如果有 example，优先使用
    if (schema.example !== undefined) {
        return schema.example;
    }
    // 如果有 enum，随机选一个
    if (schema.enum && schema.enum.length > 0) {
        return faker_1.faker.helpers.arrayElement(schema.enum);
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
                return faker_1.faker.number.int({ min: schema.minimum, max: schema.maximum });
            }
            if (schema.minimum !== undefined) {
                return faker_1.faker.number.int({ min: schema.minimum, max: schema.minimum + 1000 });
            }
            if (schema.maximum !== undefined) {
                return faker_1.faker.number.int({ min: Math.max(0, schema.maximum - 1000), max: schema.maximum });
            }
            return type === 'integer'
                ? faker_1.faker.number.int({ min: 1, max: 1000 })
                : faker_1.faker.number.float({ min: 0, max: 1000, fractionDigits: 2 });
        case 'boolean':
            return faker_1.faker.datatype.boolean();
        case 'array':
            if (schema.items) {
                const count = faker_1.faker.number.int({ min: 1, max: 3 });
                return Array.from({ length: count }, () => generateMockData(schema.items, options));
            }
            return [faker_1.faker.word.sample()];
        case 'object':
            if (schema.properties) {
                const obj = {};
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
            return faker_1.faker.word.sample();
    }
}
function generateMockFromSpec(spec, options = {}) {
    const mockData = {};
    const schemas = spec.components?.schemas || {};
    for (const [name, schema] of Object.entries(schemas)) {
        mockData[name] = generateMockData(schema, options);
    }
    return mockData;
}
function generateRouteMock(spec, path, method, options = {}) {
    const pathItem = spec.paths[path];
    if (!pathItem)
        return null;
    const operation = pathItem[method.toLowerCase()];
    if (!operation)
        return null;
    // 尝试从 responses 中获取 schema
    const responses = operation.responses;
    if (!responses)
        return null;
    // 优先 200 响应
    const successResponse = responses['200'] || responses['201'] || responses['default'];
    if (!successResponse)
        return null;
    let schema = successResponse.schema;
    if (!schema && successResponse.content?.['application/json']?.schema) {
        schema = successResponse.content['application/json'].schema;
    }
    if (schema) {
        return generateMockData((0, openapi_parser_1.resolveSchema)(spec, schema), options);
    }
    return { message: 'Mock data generated' };
}
function applyScenario(data, scenario) {
    switch (scenario) {
        case 'failure':
            return {
                error: true,
                message: 'Mock error response',
                code: faker_1.faker.number.int({ min: 400, max: 599 }),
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
//# sourceMappingURL=mock-generator.js.map