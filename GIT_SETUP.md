# Instruções para Publicar no GitHub/GitLab

## 📋 Pré-requisitos
- Git instalado e configurado com seu email e nome
- Conta no GitHub ou GitLab

## 🚀 Passos para Publicar

### 1. Criar Repositório Remoto
**GitHub:**
1. Aceda a https://github.com/new
2. Crie um repositório com nome `papelada-app`
3. NÃO inicialize com README, .gitignore ou LICENSE (já temos localmente)

**GitLab:**
1. Aceda a https://gitlab.com/projects/new
2. Crie um projeto com nome `papelada-app`

### 2. Configurar Remote e Fazer Push
```bash
# Copie a URL HTTPS ou SSH do repositório criado
# Exemplo (substitua USERNAME):
git remote add origin https://github.com/USERNAME/papelada-app.git

# Verificar remote configurado
git remote -v

# Fazer push de todos os commits
git branch -M main
git push -u origin main
```

### 3. Verificar Commits
Após o push, aceda ao repositório online e verifique:
- ✅ 2 commits visíveis (Initial commit + Implementar ScreenOrientation)
- ✅ Histórico com mensagens de commit bem estruturadas
- ✅ Código-fonte completo e estruturado

## 📝 Estrutura de Commits Locais

O projeto possui commits progressivos:
1. **Initial commit** - Estrutura base do projeto Ionic
2. **feat: Implementar controlo de orientação** - ScreenOrientation para bloquear landscape

## 🔗 URL para Relatório
Após publicar, copie a URL do repositório (ex: `https://github.com/USERNAME/papelada-app`) para o relatório da Etapa 3.

## ℹ️ Dicas
- Use HTTPS se não tiver SSH configurado
- Se receber erro de autenticação, configure um token pessoal em vez de password
- Faça commits regulares com mensagens descritivas durante desenvolvimento
