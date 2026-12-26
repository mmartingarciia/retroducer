export interface EspStatus {
    connected: boolean;
    freeSpace?: number;
    totalSpace?: number;
    ip?: string;
}

export interface EspFile {
    name: string;
    size: number;
}
