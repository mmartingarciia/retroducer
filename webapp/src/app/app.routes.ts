import { Routes } from '@angular/router';
import { DashboardComponent } from './features/dashboard/dashboard';
import { SyncComponent } from './features/sync/sync.component';
import { AlbumDetailsComponent } from './features/album-details/album-details';
import { CallbackComponent } from './features/callback/callback';

export const routes: Routes = [
    { path: '', component: DashboardComponent },
    { path: 'sync', component: SyncComponent },
    { path: 'album/:id', component: AlbumDetailsComponent },
    { path: 'callback', component: CallbackComponent },
    { path: '**', redirectTo: '' }
];
