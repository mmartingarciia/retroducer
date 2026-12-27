import { Routes } from '@angular/router';
import { AlbumDetail } from './screens/library/album-detail';
import { Albums } from './screens/library/albums';
import { ArtistDetail } from './screens/library/artist-detail';
import { Artists } from './screens/library/artists';
import { Search } from './screens/library/search';
import { Tracks } from './screens/library/tracks';
import { Device } from './screens/device/device';
import { Callback } from './screens/callback/callback';
import { SpotifyAlbumDetail } from './screens/spotify/album-detail';
import { SpotifyArtistDetail } from './screens/spotify/artist-detail';
import { FollowedArtists } from './screens/spotify/followed-artists';
import { LikedTracks } from './screens/spotify/liked-tracks';
import { PlaylistDetail } from './screens/spotify/playlist-detail';
import { Playlists } from './screens/spotify/playlists';
import { SavedAlbums } from './screens/spotify/saved-albums';
import { SpotifyAccount } from './screens/spotify/account';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'albums' },
  { path: 'albums', component: Albums },
  { path: 'albums/:id', component: AlbumDetail },
  { path: 'artists', component: Artists },
  { path: 'artists/:name', component: ArtistDetail },
  { path: 'tracks', component: Tracks },
  { path: 'search', component: Search },
  { path: 'device', component: Device },
  { path: 'spotify/playlists', component: Playlists },
  { path: 'spotify/playlists/:id', component: PlaylistDetail },
  { path: 'spotify/liked', component: LikedTracks },
  { path: 'spotify/albums', component: SavedAlbums },
  { path: 'spotify/albums/:id', component: SpotifyAlbumDetail },
  { path: 'spotify/artists', component: FollowedArtists },
  { path: 'spotify/artists/:id', component: SpotifyArtistDetail },
  { path: 'spotify/account', component: SpotifyAccount },
  { path: 'callback', component: Callback },
  { path: '**', redirectTo: '' },
];
