import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { LibraryDataService } from '../services/library-data.service';

/**
 * Guarda responsavel por proteger rotas que exigem sessao ativa.
 */
export const authGuard: CanActivateFn = () => {
  const libraryDataService = inject(LibraryDataService);
  const router = inject(Router);

  return libraryDataService
    .ready()
    .then(() => libraryDataService.isLoggedIn || router.createUrlTree(['/login']));
};
