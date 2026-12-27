import { Routes } from '@angular/router';
import { AlbumDetail } from './screens/library/album-detail';
import { Albums } from './screens/library/albums';
import { ArtistDetail } from './screens/library/artist-detail';
import { Artists } from './screens/library/artists';
import { Search } from './screens/library/search';
import { Tracks } from './screens/library/tracks';
import { Device } from './screens/device/device';
import { Callback } from './screens/callback/callback';
import { LikedTracks } from './screens/spotify/liked-tracks';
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
  { path: 'spotify/liked', component: LikedTracks },
  { path: 'spotify/account', component: SpotifyAccount },
  { path: 'callback', component: Callback },
  { path: '**', redirectTo: '' },
];
