import { Routes } from '@angular/router';
import { AlbumDetail } from './screens/library/album-detail';
import { Albums } from './screens/library/albums';
import { ArtistDetail } from './screens/library/artist-detail';
import { Artists } from './screens/library/artists';
import { Search } from './screens/library/search';
import { Tracks } from './screens/library/tracks';
import { SyncComponent } from './screens/sync/sync';
import { DashboardComponent } from './screens/dashboard/dashboard';
import { AlbumDetailsComponent } from './screens/album-details/album-details';
import { CallbackComponent } from './screens/callback/callback';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'albums' },
  { path: 'albums', component: Albums },
  { path: 'albums/:id', component: AlbumDetail },
  { path: 'artists', component: Artists },
  { path: 'artists/:name', component: ArtistDetail },
  { path: 'tracks', component: Tracks },
  { path: 'search', component: Search },
  { path: 'sync', component: SyncComponent },
  // Pantallas viejas de Spotify, hasta rehacer esa vista
  { path: 'dashboard', component: DashboardComponent },
  { path: 'album/:id', component: AlbumDetailsComponent },
  { path: 'callback', component: CallbackComponent },
  { path: '**', redirectTo: '' },
];
