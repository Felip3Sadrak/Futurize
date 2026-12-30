# Futurize

## Descrição do Projeto

O **Futurize** é um gerenciador de projetos acadêmicos desenvolvido para facilitar a organização e o acompanhamento de tarefas, prazos e colaborações em projetos educacionais. A plataforma utiliza tecnologias modernas para oferecer uma experiência completa, tanto no backend quanto no frontend, com suporte para dispositivos móveis e web.

## Tecnologias Utilizadas

- **Java**: Linguagem de programação utilizada para o backend.
- **Spring Boot**: Framework para desenvolvimento de aplicações Java robustas e escaláveis.
- **SQL**: Banco de dados relacional para armazenamento e gerenciamento de dados.
- **React Native**: Framework para desenvolvimento de aplicativos móveis multiplataforma.
- **React JS**: Biblioteca JavaScript para construção de interfaces web modernas e responsivas.
- **JavaScript**: Linguagem de programação para lógica e interatividade no frontend.

## Funcionalidades Principais

- **Gerenciamento de Projetos**: Criação, edição e acompanhamento de projetos acadêmicos.
- **Kanban de Tarefas**: Visualização e organização de tarefas em um quadro Kanban.
- **Colaboração em Equipe**: Compartilhamento de projetos e tarefas entre membros da equipe.
- **Aplicativo Móvel**: Acesso às funcionalidades via aplicativo móvel (React Native).
- **Interface Web**: Acesso às funcionalidades via navegador (React JS).

## Como Executar o Projeto

### Pré-requisitos

- Java JDK (versão 11 ou superior)
- Node.js instalado
- Banco de dados MySQL ou similar
- Expo CLI instalado globalmente (para o aplicativo móvel)

### Passos para Execução

1. Clone o repositório:
   ```bash
   git clone https://github.com/seu-usuario/futurize.git
   ```

## Deploy na Vercel (front + back)

O projeto roda inteiro na Vercel a partir de `futurize-frontend/`:

- **Frontend**: Vite/React (`futurize-frontend/src`)
- **Backend**: Vercel Serverless Functions em `futurize-frontend/api/`
  (mesma API do antigo Spring Boot: `/api/Usuario`, `/api/Projeto`,
  `/api/Atividade`, `/api/Alocacao_projeto`, `/api/Alocacao_atividade`),
  com dados em **PostgreSQL** (as tabelas são criadas automaticamente).
- O backend Java em `futurize-backend/` fica apenas como referência/legado.

### Passo a passo

1. Crie um banco PostgreSQL (ex.: [Neon](https://neon.tech) ou
   Vercel Postgres) e copie a connection string.
2. Na Vercel, importe este repositório e defina **Root Directory =
   `futurize-frontend`** (framework: Vite, detectado pelo `vercel.json`).
3. Em **Settings → Environment Variables**, cadastre:
   - `DATABASE_URL` = connection string do PostgreSQL (obrigatória).
   - `VITE_API_URL` = **não** definir em produção (o padrão `/api` já é
     a função serverless; ver `.env.example`).
4. Faça o deploy. A API pode ser testada em `https://<seu-projeto>.vercel.app/api/health`.

> Sem `DATABASE_URL`, a API usa armazenamento em memória (apenas para
> desenvolvimento local) e os dados se perdem a cada restart da função.
