export interface HostToolStatus {
    id: 'web_search' | 'web_fetch';
    tool: 'web_search' | 'web_fetch';
    name: string;
    description: string;
    /** true = the selected provider can authenticate; null = host has no web service. */
    available: boolean | null;
    error?: string;
    providers: string[];
    roles: string[];
}
export declare function readHostWebTools(web: unknown): Promise<HostToolStatus[]>;
