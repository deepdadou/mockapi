export interface ServerConfig {
    port: string;
    file: string;
    delay?: number;
    scenario?: string;
}
export declare function startCommand(options: {
    port: string;
    file: string;
    delay?: string;
}): Promise<void>;
//# sourceMappingURL=start.d.ts.map