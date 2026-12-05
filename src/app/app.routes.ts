import { Routes } from '@angular/router';
import { Home } from './pages/home';
import { SectionPage } from './pages/section';

// the tab title is set by App, from the route and the language
export const routes: Routes = [
  { path: '', component: Home },
  { path: 's/:slug', component: SectionPage },
  { path: '**', redirectTo: '' },
];
