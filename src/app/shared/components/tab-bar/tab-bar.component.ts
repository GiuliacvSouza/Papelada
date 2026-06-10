import { Component, Input } from '@angular/core';

/**
 * Shared bottom tab bar component.
 * Eliminates 4x HTML repetition across Home, Library, Collections, and Search pages.
 *
 * Usage:
 * ```html
 * <app-tab-bar activeTab="home"></app-tab-bar>
 * ```
 */
@Component({
  selector: 'app-tab-bar',
  standalone: false,
  templateUrl: './tab-bar.component.html',
  styleUrls: ['./tab-bar.component.scss'],
})
export class TabBarComponent {
  /** Which tab is currently active: 'home' | 'library' | 'collections' | 'search' */
  @Input() activeTab: 'home' | 'library' | 'collections' | 'search' = 'home';

  readonly tabs: Array<{ key: string; label: string; iconOff: string; iconOn: string; route: string }> = [
    { key: 'home', label: 'Inicio', iconOff: 'home-outline', iconOn: 'home', route: '/home' },
    { key: 'library', label: 'Biblioteca', iconOff: 'book-outline', iconOn: 'book', route: '/library' },
    { key: 'collections', label: 'Listas', iconOff: 'list-outline', iconOn: 'list', route: '/collections' },
    { key: 'search', label: 'Buscar', iconOff: 'search-outline', iconOn: 'search', route: '/search' },
  ];
}