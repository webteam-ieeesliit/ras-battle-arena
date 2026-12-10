export function base32Encode(bytes: Uint8Array): string;
export function newSecret(): string;
export function codeAt(secret: string, step: number): string;
export function matchingStep(secret: string, code: string, now?: number): number | null;
