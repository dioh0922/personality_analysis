import { Routes } from '@angular/router';

export const routes: Routes = [
  {path: '', redirectTo: 'beer', pathMatch: 'full'},
  {path: 'beer', loadComponent: () => import('./beer/beer').then(m => m.Beer)},
  {path: 'discussion', loadComponent: () => import('./discussion/discussion').then(m => m.Discussion)},
  {path: 'sake', loadComponent: () => import('./sake/sake').then(m => m.Sake)},
  {path: 'sake-review', loadComponent: () => import('./sake/sake-review-page/sake-review-page').then(m => m.SakeReviewPage)},
  {path: 'recommend', loadComponent: () => import('./recommend/recommend').then(m => m.Recommend)},
  {path: 'todo', loadComponent: () => import('./todo/todo').then(m => m.Todo)},
  {path: 'vector', loadComponent: () => import('./vector/vector').then(m => m.Vector)},
];
