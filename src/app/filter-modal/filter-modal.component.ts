import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalController, IonicModule } from '@ionic/angular';

export interface Colecao {
  id: number;
  nome: string;
  checked: boolean;
}

export interface FilterResult {
  lista: string;
  colecoes: Colecao[];
}

@Component({
  selector: 'app-filter-modal',
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule],
  templateUrl: './filter-modal.component.html',
  styleUrls: ['./filter-modal.component.scss'],
})
export class FilterModalComponent implements OnInit {

  // Valores iniciais opcionais passados pela página pai
  @Input() initialLista: string = 'pendente';
  @Input() initialColecoes: Colecao[] = [];

  selectedLista: string = 'pendente';

  colecoes: Colecao[] = [
    { id: 1, nome: 'Coleção criada pelo utilizador 1', checked: true },
    { id: 2, nome: 'Coleção criada pelo utilizador 2', checked: false },
    { id: 3, nome: 'Coleção criada pelo utilizador 3', checked: true },
    { id: 4, nome: 'Coleção criada pelo utilizador 4', checked: false },
  ];

  constructor(private modalCtrl: ModalController) {}

  ngOnInit() {
    // Aplica estado inicial se fornecido pela página pai
    if (this.initialLista) {
      this.selectedLista = this.initialLista;
    }
    // Sempre aplica as colecoes iniciais fornecidas (pode ser array vazio),
    // assim o modal pode exibir corretamente o estado "sem coleções".
    if (this.initialColecoes !== undefined && this.initialColecoes !== null) {
      this.colecoes = this.initialColecoes;
    }
  }

  selectLista(lista: string) {
    this.selectedLista = lista;
  }

  applyFilter() {
    const result: FilterResult = {
      lista: this.selectedLista,
      colecoes: this.colecoes,
    };
    this.modalCtrl.dismiss(result, 'apply');
  }

  dismiss() {
    this.modalCtrl.dismiss(null, 'cancel');
  }
}