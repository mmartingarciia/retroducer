export interface PlaylistTrack {
    id: string; // Spotify ID
    name: string;
    artist: string;
    album: string;
    cover?: string;
    addedAt: number;
    // Local file linkage
    localFile?: File;
    status: 'missing' | 'linked' | 'uploaded';
}
