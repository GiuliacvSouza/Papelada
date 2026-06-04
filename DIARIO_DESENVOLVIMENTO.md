# Diário de desenvolvimento

Aluna: Giulia Souza  
Trabalho: Individual  
Projeto: Papelada  
Início do desenvolvimento: 30 de março de 2026

## Sessão 1 - 30 de março de 2026

Objetivo:
Início do desenvolvimento do protótipo e definição da estrutura principal da aplicação.

Atividades realizadas:
- Analisei as funcionalidades principais que a aplicação deveria ter.
- Defini as páginas principais da app: detalhe do livro, coleções, início, biblioteca, perfil e pesquisa.
- Comecei a implementar a estrutura visual das telas principais em HTML e SCSS.
- Criei botões, áreas de conteúdo e elementos base das páginas.

Problemas:
- Ainda não existia uma estrutura visual comum entre as várias telas.

Solução:
- Comecei por construir as telas principais separadamente, para depois uniformizar os componentes repetidos.

Decisões:
- Desenvolver primeiro a interface principal antes de avançar para a lógica de dados.
- Usar Ionic Components como base da interface.

## Sessão 2 - 3 de abril de 2026

Objetivo:
Continuar a construção visual das páginas principais.

Atividades realizadas:
- Trabalhei nas páginas `book-detail`, `collections`, `home`, `library`, `perfil` e `search`.
- Ajustei estilos, espaçamentos, botões e organização dos conteúdos.
- Comecei a definir o aspeto visual da aplicação Papelada.

Problemas:
- Algumas páginas ainda tinham espaçamentos inconsistentes.

Solução:
- Fui ajustando o CSS de cada página e mantendo padrões visuais semelhantes.

Decisões:
- Manter uma navegação inferior fixa para as áreas principais da app.
- Deixar detalhes finos de CSS para fases posteriores.

## Sessão 3 - 8 de abril de 2026

Objetivo:
Implementar as ligações entre as páginas principais.

Atividades realizadas:
- Configurei as rotas da aplicação no Angular Router.
- Liguei as páginas através da tab-bar.
- Criei navegação para `home`, `library`, `collections`, `search` e `perfil`.
- Comecei a testar o fluxo de navegação entre páginas.

Problemas:
- Algumas ligações ainda não transportavam informação entre páginas.

Solução:
- Organizei as rotas e deixei preparado o uso de parâmetros para a página de detalhe do livro.

Decisões:
- Utilizar o Angular Router como mecanismo principal de navegação.
- Usar rotas protegidas para páginas internas da aplicação.

## Sessão 4 - 12 de abril de 2026

Objetivo:
Implementar a ligação ao perfil do utilizador e preparar a autenticação.

Atividades realizadas:
- Criei/ajustei as páginas de login e cadastro.
- Liguei o botão de perfil à respetiva página.
- Comecei a estruturar a lógica de sessão do utilizador.
- Preparei a utilização de um guard para proteger páginas internas.

Problemas:
- O perfil ainda não tinha todos os botões funcionais.
- As validações de login e cadastro ainda estavam incompletas.

Solução:
- Mantive primeiro o fluxo principal funcional e deixei os detalhes de validação para uma fase posterior.

Decisões:
- Separar as páginas públicas (`login` e `cadastro`) das páginas internas.
- Usar um service para centralizar a lógica do utilizador.

## Sessão 5 - 17 de abril de 2026

Objetivo:
Implementar o service de ligação à API Google Books.

Atividades realizadas:
- Criei o `GoogleBooksService`.
- Implementei métodos para pesquisar livros e obter detalhes de um livro pelo identificador.
- Criei a transformação dos dados da API para o modelo usado pela app.
- Comecei a usar os dados da API na aplicação.

Problemas:
- A API Google Books nem sempre devolvia dados completos ou organizados por género de forma consistente.

Solução:
- Criei funções de normalização e fallback para título, autor, descrição, capa e categorias.

Decisões:
- Centralizar todas as chamadas à Google Books API num service próprio.
- Criar modelos próprios da app em vez de usar diretamente a estrutura da API.

## Sessão 6 - 22 de abril de 2026

Objetivo:
Implementar a página inicial com sugestões de livros.

Atividades realizadas:
- Comecei a implementar a `home`.
- Inicialmente usei três géneros fixos de exemplo: Romance, Mistério e Biografias.
- Carreguei livros por género através do service da Google Books.
- Ajustei a apresentação dos livros na página inicial.

Problemas:
- Os resultados por género da Google Books não vinham sempre com boa qualidade.
- Alguns géneros não devolviam livros relevantes ou repetiam resultados.

Solução:
- Ajustei as queries usadas para procurar livros.
- Usei filtros e normalização para melhorar a apresentação dos resultados.

Decisões:
- Começar com géneros fixos para validar a interface antes de ligar às preferências reais do utilizador.

## Sessão 7 - 27 de abril de 2026

Objetivo:
Implementar a pesquisa de livros.

Atividades realizadas:
- Implementei a página `search`.
- Criei a pesquisa por texto usando a API Google Books.
- Adicionei tratamento de loading, resultados vazios e mensagens de erro.
- Implementei a navegação dos resultados para a página de detalhe.

Problemas:
- Os resultados da API vinham com livros duplicados ou pouco relevantes.

Solução:
- Criei funções para remover duplicados e ordenar resultados por relevância.

Decisões:
- Usar ranking próprio para melhorar a qualidade dos resultados apresentados.

## Sessão 8 - 2 de maio de 2026

Objetivo:
Uniformizar a apresentação dos livros na app.

Atividades realizadas:
- Percebi que os cards de livros estavam diferentes entre páginas.
- Criei o componente reutilizável `BookCardComponent`.
- Criei o componente `BooksGridComponent` para organizar os cards em grelha ou scroll.
- Apliquei os componentes na `home` e na `search`.

Problemas:
- Os cards tinham tamanhos e espaçamentos diferentes conforme a página.

Solução:
- Centralizei a apresentação dos livros em componentes partilhados.

Decisões:
- Usar componentes reutilizáveis para evitar duplicação de HTML e CSS.
- Manter o layout de livros consistente em toda a aplicação.

## Sessão 9 - 8 de maio de 2026

Objetivo:
Implementar a base de dados lógica e a persistência da aplicação.

Atividades realizadas:
- Comecei a implementar a camada de dados para utilizadores, livros, listas, coleções e comentários.
- Criei o `LibraryDataService`.
- Modelei utilizador, livros, coleções, leituras e avaliações.
- Preparei também ficheiros relacionados com SQLite: `schema.sql`, `create-db.js` e `app.db`.

Problemas:
- Era necessário guardar informação da biblioteca, listas, coleções e comentários entre sessões.

Solução:
- Centralizei a lógica de persistência no `LibraryDataService`.
- Estruturei os dados locais como uma base de dados lógica da aplicação.

Decisões:
- Usar services para separar a lógica de dados da interface.
- Manter uma estrutura de dados coerente para facilitar listas, coleções e avaliações.

## Sessão 10 - 13 de maio de 2026

Objetivo:
Implementar listas e coleções.

Atividades realizadas:
- Implementei listas de sistema para leituras ativas, pendentes, concluídas e interrompidas.
- Implementei coleções personalizadas.
- Criei métodos para adicionar, remover, criar, editar e apagar coleções.
- Liguei a página `library` aos estados de leitura.
- Liguei a página `collections` às coleções personalizadas.

Problemas:
- Inicialmente pensei em guardar listas e coleções numa tabela/estrutura única, mas as listas precisavam de um estado nativo.

Solução:
- Mantive uma estrutura comum de coleções, mas diferenciei coleções de sistema e coleções personalizadas.
- Associei as listas de sistema a categorias como ativa, pendente, concluída e interrompida.

Decisões:
- Tratar listas como coleções de sistema.
- Permitir coleções personalizadas separadas das listas fixas da biblioteca.

## Sessão 11 - 18 de maio de 2026

Objetivo:
Criar os modais para adicionar livros a listas e coleções.

Atividades realizadas:
- Criei o `FilterModalComponent`.
- Implementei a seleção da lista de leitura.
- Implementei a seleção de coleções personalizadas.
- Liguei o modal à página de detalhe do livro.

Problemas:
- Era necessário mostrar no modal o estado atual do livro nas listas e coleções.

Solução:
- Passei dados iniciais para o modal e atualizei o estado depois da confirmação.

Decisões:
- Usar `ModalController` para manter o utilizador na página de detalhe enquanto altera listas e coleções.

## Sessão 12 - 22 de maio de 2026

Objetivo:
Implementar comentários e avaliações básicas.

Atividades realizadas:
- Criei o modal de avaliação (`ReviewModalComponent`).
- Implementei a seleção de nota por estrelas.
- Implementei comentários associados ao livro.
- Guardei avaliações no service de dados.
- Apresentei avaliações na página de detalhe.

Problemas:
- Era necessário impedir avaliações vazias sem nota/comentário útil.

Solução:
- Adicionei regras simples para só guardar avaliações com conteúdo válido.

Decisões:
- Permitir editar avaliações do utilizador ativo.
- Calcular e apresentar média das avaliações quando existirem comentários.

## Sessão 13 - 25 de maio de 2026

Objetivo:
Implementar a escolha de géneros no perfil.

Atividades realizadas:
- Implementei o modal de seleção de géneros no perfil.
- Criei o `UserPreferencesService`.
- Liguei os géneros preferidos do utilizador à página inicial.
- Substituí progressivamente os géneros fixos da home por géneros escolhidos no perfil.

Problemas:
- A lista de géneros vinda da API podia ficar extensa ou pouco organizada.

Solução:
- Normalizei os géneros e adicionei pesquisa dentro do modal.

Decisões:
- Guardar os géneros preferidos no perfil do utilizador.
- Limitar a seleção de géneros para manter a experiência simples.

## Sessão 14 - 28 de maio de 2026

Objetivo:
Adicionar fotos e livros recomendados aos comentários.

Atividades realizadas:
- Adicionei suporte a fotos nas avaliações.
- Integrei a Camera do Capacitor.
- Criei o `RecommendedBookSearchModalComponent`.
- Permiti pesquisar e associar livros recomendados dentro de uma avaliação.
- Mostrei fotos e recomendações na página de detalhe.

Problemas:
- Era necessário gerir limites de fotos e recomendações para não sobrecarregar o comentário.

Solução:
- Defini limites máximos e normalizei os dados antes de guardar.

Decisões:
- Usar funcionalidades nativas do Capacitor para enriquecer as avaliações.
- Manter as recomendações como parte do comentário do utilizador.

## Sessão 15 - 31 de maio de 2026

Objetivo:
Melhorar validações, botões pendentes e detalhes visuais.

Atividades realizadas:
- Ajustei botões do perfil.
- Melhorei validações de cadastro e login.
- Trabalhei nos detalhes finais de CSS.
- Ajustei campos de senha e interação com os formulários.
- Revisei fluxos principais da aplicação.

Problemas:
- Alguns botões do perfil ainda estavam incompletos.
- A edição da senha precisava permitir apagar caracteres separadamente.
- Algumas validações ainda eram demasiado simples.

Solução:
- Melhorei progressivamente os campos e validações mais importantes para o protótipo.

Decisões:
- Priorizar os fluxos principais avaliados no protótipo funcional.

## Sessão 16 - 1 de junho de 2026

Objetivo:
Alinhar o projeto com os requisitos formais da Etapa 3.

Atividades realizadas:
- Substituí a persistência baseada em `localStorage` por Ionic Storage.
- Criei o ficheiro `src/assets/data/library-content.json`.
- Passei a consumir o ficheiro JSON no service de pesquisa/conteúdo.
- Criei o ficheiro `IA_E_AJUDA_HUMANA.md`.
- Completei o diário de desenvolvimento.
- Preparei a plataforma Android com Capacitor.
- Configurei o bloqueio da aplicação em portrait.
- Gerei um APK debug para teste.

Problemas:
- A geração do APK inicialmente falhou porque o `JAVA_HOME` não estava configurado.
- Depois foi necessário configurar a localização do Android SDK.

Solução:
- Usei o JDK embutido no Android Studio.
- Configurei o SDK local em `android/local.properties`.
- Voltei a executar o build Android até gerar o APK com sucesso.

Decisões:
- Manter o armazenamento local encapsulado no `LibraryDataService`.
- Usar JSON para parametrizar queries e géneros iniciais.
- Validar o APK em dispositivo físico antes da entrega.
