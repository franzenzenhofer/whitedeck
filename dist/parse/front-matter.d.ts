export interface FrontMatter {
    readonly data: Readonly<Record<string, unknown>>;
    readonly content: string;
}
export declare const splitFrontMatter: (source: string) => FrontMatter;
