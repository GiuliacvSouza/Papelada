/**
 * Utilitários de desenvolvimento para limpar dados e facilitar testes.
 * Use apenas em ambiente de desenvolvimento/entrega.
 */

import { LibraryDataService } from './library-data.service';

/**
 * Limpa todos os dados de usuário armazenados.
 * Retorna a base de dados vazia após a limpeza.
 */
export async function clearAppData(libraryDataService: LibraryDataService): Promise<void> {
  console.log('🧹 Limpando todos os dados da aplicação...');
  await libraryDataService.clearAllData();
  console.log('✅ Todos os dados foram removidos com sucesso!');
}

/**
 * Exibe informações sobre o estado atual do banco de dados.
 */
export function logDatabaseState(libraryDataService: LibraryDataService): void {
  libraryDataService.getSession().subscribe(activeUserId => {
    console.log('📊 Estado da Base de Dados:');
    console.log('   Usuário Ativo:', activeUserId ?? 'Nenhum (não autenticado)');
  });
}
