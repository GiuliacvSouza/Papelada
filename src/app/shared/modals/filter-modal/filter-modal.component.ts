import { Component, Input, OnInit } from '@angular/core';
import { ModalController } from '@ionic/angular';

/**
 * Colecao exibida no modal de filtro.
 */
export interface Colecao {
  id: number;
  nome: string;
  checked: boolean;
}

export type FilterList = '' | 'ativa' | 'pendente' | 'concluida' | 'interrompida';

/**
 * Resultado aplicado pelo utilizador no modal.
 */
export interface FilterResult {
  lista: FilterList;
  colecoes: Colecao[];
}

/**
 * Modal responsavel por escolher lista de leitura e colecoes do livro.
 *
 * Funcionalidades:
 * - Selecao de estado de leitura
 * - Marcacao de colecoes personalizadas
 * - Retorno dos filtros aplicados para a pagina pai
 */
@Component({
  selector: 'app-filter-modal',
  standalone: false,
  templateUrl: './filter-modal.component.html',
  styleUrls: ['./filter-modal.component.scss'],
})
export class FilterModalComponent implements OnInit {
  @Input() initialLista: FilterList = '';
  @Input() initialColecoes: Colecao[] = [];

  selectedLista: FilterList = '';

  colecoes: Colecao[] = [
    { id: 1, nome: 'Colecao criada pelo utilizador 1', checked: true },
    { id: 2, nome: 'Colecao criada pelo utilizador 2', checked: false },
    { id: 3, nome: 'Colecao criada pelo utilizador 3', checked: true },
    { id: 4, nome: 'Colecao criada pelo utilizador 4', checked: false },
  ];

  constructor(private modalCtrl: ModalController) {}

  /**
   * Aplica os valores iniciais recebidos da pagina pai.
   */
  ngOnInit(): void {
    if (this.initialLista) {
      this.selectedLista = this.initialLista;
    }

    // Permite array vazio para representar corretamente o estado sem colecoes.
    if (this.initialColecoes != null) {
      this.colecoes = this.initialColecoes;
    }
  }

  /**
   * Atualiza a lista selecionada no modal.
   */
  selectLista(lista: FilterList): void {
    this.selectedLista = this.selectedLista === lista ? '' : lista;
  }

  /**
   * Fecha o modal devolvendo a selecao aplicada.
   */
  applyFilter(): void {
    const result: FilterResult = {
      lista: this.selectedLista,
      colecoes: this.colecoes,
    };
    this.modalCtrl.dismiss(result, 'apply');
  }

  /**
   * Fecha o modal sem aplicar alteracoes.
   */
  dismiss(): void {
    this.modalCtrl.dismiss(null, 'cancel');
  }
}
