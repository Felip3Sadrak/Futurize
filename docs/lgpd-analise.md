# Futurize — Análise e Mapeamento LGPD

> Auditoria técnica de código (frontend + API serverless + banco) realizada em dezembro/2026.
> Este documento **não é assessoria jurídica**: serve como mapa de conformidade para validação
> com advogado e/ou encarregado de proteção de dados. Base: Lei nº 13.709/2018 (LGPD).

## 1. Resumo executivo

A plataforma coleta poucos dados, mas os protege mal. Os riscos estruturais não são
burocráticos — são de **segurança da informação**: senhas em texto puro, API sem
autenticação/autorização e exposição pública de senhas/e-mails de todos os usuários.
A camada de governança LGPD (aviso de privacidade, canal do titular, registro de
operações, retenção, plano de incidentes) está praticamente ausente.

| Dimensão | Situação |
|---|---|
| Dados coletados (inventário) | Limitado e mapeável (ver §2) |
| Segurança (art. 46) | ❌ Crítica — senhas em texto puro, API sem auth |
| Transparência (art. 9º) | ❌ Inexistente — sem política/termos |
| Direitos do titular (art. 18/19) | ⚠️ Parcial (exportar/editar/excluir existem, sem canal nem verificação) |
| Retenção/eliminação (art. 15/16) | ⚠️ Parcial — exclusão de conta existe, sem política nem expurgo |
| Transferência internacional (art. 33) | ❌ Neon/Vercel/Google nos EUA, sem registro/mitigation |
| Governança (art. 37/41/48) | ❌ Sem ROPA, encarregado ou plano de resposta a incidentes |

## 2. Inventário de dados pessoais

| Categoria | Dados | Origem | Onde fica | Quem acessa |
|---|---|---|---|---|
| **Cadastro/conta** | `nome`, `email`, **`senha` (texto puro)**, `id`, `ativo` | Formulário de cadastro | PostgreSQL (Neon) — `usuario` | **Qualquer pessoa** via `GET /api/Usuario` (ver G03) |
| **Sessão no navegador** | `@user` = **ID numérico do usuário** | Login | `localStorage` do navegador | O próprio navegador; falsificável por qualquer pessoa |
| **Conteúdo acadêmico** | Projetos (título, datas, estado, `gestor`), atividades (título, descrição, datas, estado, dificuldade, prioridade, `responsavel`), alocações projeto/atividade | Uso da plataforma | PostgreSQL — `projeto`, `atividade`, `alocacao_*` | Membros alocados — e, na prática, qualquer chamador da API |
| **Texto livre** | Descrições de tarefas/projetos podem conter dados de terceiros inseridos pelo usuário | Digitação livre | PostgreSQL | Idem |
| **Preferências** | Tema (`fz-theme-mode`), sidebar expandida (`fz-sidebar-expanded`) | Interação | `localStorage` | Só o próprio navegador (baixo risco) |
| **Logs técnicos** | IP, user-agent, URL, timestamps, erros | Requisições | Logs da Vercel e do Neon; `console.*` no navegador (ex.: `List/index.jsx:140` registra atividade completa) | Vercel/Neon (operadores) |
| **Telemetria de terceiros** | IP/UA na requisição à fonte Poppins | CSS `@import` em `src/index.css:1` | Google Fonts (EUA) | Google |

**O que NÃO é coletado** (pontos positivos): nenhuma categoria de dado sensível
(art. 11 — sem saúde, biometria, religião etc.), sem pagamento, sem geolocalização,
sem cookies de rastreamento/publicidade, sem analytics de terceiros.

## 3. Fluxos principais

1. **Cadastro** — nome/e-mail/senha → `POST /api/Usuario` → insert em texto puro. Sem
   confirmação de e-mail, sem aceite de termos/privacidade, sem registro de consentimento.
2. **Login** — `POST /api/Usuario/login` compara senha em texto puro e devolve o **ID puro**,
   guardado em `localStorage` (`src/context/auth.jsx:40`). Não há token, sessão ou expiração.
3. **Uso** — projetos/tarefas/alocações via API **sem nenhum header de autorização**:
   saber (ou adivinhar) um ID basta para ler, alterar e até apagar dados de qualquer usuário.
4. **Compartilhamento interno** — membros de um projeto veem nome/e-mail uns dos outros
   (esperado), mas as respostas enriquecidas incluem **`senha` de responsáveis e membros**
   (`api/_lib/app.js:116` `pubUsuario`, `:131` `USUARIO_JSON`) e a tela de adicionar membro
   baixa **todos** os usuários com senhas (`HeaderKanban.jsx:46`).
5. **Direitos do titular (parcial)** — em Configurações: editar perfil
   (`PUT /api/Usuario`), **exportar meus dados em JSON** e **excluir a conta**
   (`DELETE /api/Usuario/:id`, com cascata em alocações e `SET NULL` em responsável).
6. **Operadores** — Vercel (hospedagem/CDN/logs), Neon (PostgreSQL, endpoint em
   `us-east-1`), Google Fonts. Sem inventário de sub-operadores nem contratos arquivados.

## 4. Bases legais prováveis (a formalizar)

| Finalidade | Base sugerida (art. 7º) | Observação |
|---|---|---|
| Criar conta e operar projetos/Kanban | Execução de contrato (V) ou consentimento (I) | Hoje **nenhuma** é colhida/formalizada no cadastro |
| Exibir membros/responsável a outros membros | Execução de contrato (V) | Deve usar só o mínimo (nome), nunca e-mail/senha |
| Logs de segurança/operação | Legítimo interesse (IX) c/c art. 10 | Exige finalidade documentada e retenção definida |
| Exportação/eliminação pelo titular | Cumprimento de obrigação legal (II) — art. 18 | Implementado parcialmente (sem verificação de identidade) |

## 5. Direitos do titular (art. 18/19) — estado atual

| Direito | Existe? | Evidência/limitação |
|---|---|---|
| Confirmação e acesso | ⚠️ Parcial | Exportar JSON em Configurações; sem canal formal |
| Correção | ✅ Parcial | Edição de nome/e-mail em Configurações |
| Anonimização/bloqueio/eliminação | ⚠️ Parcial | Excluir conta existe, mas `projeto.gestor` fica órfão (sem FK, `app.js:38`), backups/logs persistem sem prazo |
| Portabilidade | ⚠️ Parcial | JSON estruturado dos próprios dados ✓; sem confirmação de escopo/formato |
| Informação sobre compartilhamento | ❌ | Nenhuma política pública lista Vercel/Neon/Google |
| Revogação do consentimento | ❌ | Só via exclusão total da conta; sem granularidade |
| Canal + prazo (art. 19) | ❌ | Sem e-mail/formulário do encarregado, sem SLA/controle de pedidos |

## 6. Gaps encontrados (priorizados)

### 🔴 P0 — Críticos (segurança / exposição imediata)

| # | Gap | Art. LGPD | Evidência | Recomendação |
|---|---|---|---|---|
| G01 | **Senhas em texto puro** no banco, em trânsito entre camadas e em respostas | 46, 48 | `app.js:29` (`senha TEXT`), insert `:151-154`, comparação `:421` | Hash com Argon2/bcrypt (+salt), migrar/resetar senhas existentes, nunca devolver senha em DTO |
| G02 | **API sem autenticação/autorização**: login devolve só o ID; qualquer pessoa lê/altera/apaga qualquer dado | 46 | `auth.jsx:40` (`@user` = ID), endpoints sem checagem em `app.js` | Token de sessão assinado (JWT/cookie httpOnly), authz por recurso (só gestor/membros), rate-limit no login |
| G03 | **Exposição de senhas e e-mails de todos os usuários** a qualquer chamador | 6º III (minimização), 46 | `pubUsuario` `:116`, `USUARIO_JSON` `:131`, `GET /api/Usuario` público; uso em `HeaderKanban.jsx:46` | DTO público mínimo (`id`, `nome`); e-mail só para membros do projeto; remover `senha` de toda resposta |
| G04 | **Sem aviso de privacidade/termos nem registro de consentimento** no cadastro | 9º, 6º VI, 7º I | Nenhuma página/rota de privacidade; cadastro sem checkbox | Página de Privacidade + Termos, checkbox não pré-marcado com versão/data do aceite gravados |

### 🟠 P1 — Altos (governança e direitos)

| # | Gap | Art. | Recomendação |
|---|---|---|---|
| G05 | **Sem canal do titular nem encarregado** (DPO) e sem processo/SLA do art. 19 | 18, 19, 41 | Canal público (e-mail/formulário), encarregado nomeado, fluxo com verificação de identidade e registro de pedidos (Res. ANPD nº 2/2022 atenua parte das obrigações de agentes de pequeno porte — não dispensa segurança/transparência) |
| G06 | **Retenção indefinida e eliminação incompleta** (órfãos em `projeto.gestor`, backups Neon, logs Vercel) | 15, 16, 6º I/II | Tabela de retenção por categoria + rotina de expurgo/anonimização (incl. janela de backup) |
| G07 | **Transferência internacional sem registro**: Neon (EUA), Vercel (global/EUA), Google Fonts (EUA) | 33 | Mapear regiões, arquivar DPA/cláusulas dos operadores, informar no aviso; auto-hospedar a fonte |
| G08 | **Sem registro das operações (ROPA)** — este documento pode ser a base | 37 | Manter inventário vivo (finalidades, bases, categorias, compartilhamentos, medidas) |
| G09 | **Sem plano de resposta a incidentes** (detecção, contenção, comunicação à ANPD/titulares no prazo regulamentar) | 48 | Playbook mínimo + contatos; simular um incidente envolvendo a base de usuários |
| G10 | **Possível público menor de idade** (contexto acadêmico) sem trava de idade/consentimento parental | 14 | Definir idade mínima ou fluxo de consentimento dos pais; declarar no aviso |
| G11 | **Força bruta e enumeração**: login sem rate-limit/lockout e mensagens que distinguem "usuário não cadastrado" de "senha incorreta" | 46 | Rate-limit, backoff, mensagem genérica única |
| G12 | **Validação só no frontend**: API aceita senha curta/um único caractere via chamada direta; sem confirmação de e-mail (cadastro com e-mail alheio) | 6º V (qualidade), 46 | Validar no servidor (mesma regra do front) + confirmação de e-mail |

### 🟡 P2 — Médios (higiene e accountability)

| # | Gap | Art./nota |
|---|---|---|
| G13 | Código legado guarda senhas no navegador (`users_bd` em `auth.jsx:66-70`, hoje sem uso no cadastro novo) | 46 — remover o código morto |
| G14 | `console.log` com dados de tarefas no navegador (`List/index.jsx:140`, `Card/index.jsx:243`) | 46 — remover em produção |
| G15 | CORS aberto (`*`) na API amplia superfície de abuso dos endpoints públicos | 46 — restringir à origem da Vercel |
| G16 | Texto livre sem orientação: usuários podem inserir dados sensíveis/de terceiros nas descrições | 6º I/III — cláusula nos Termos + dica na UI |
| G17 | Sem inventário de contratos/sub-operadores (Vercel, Neon, Google) nem revisão periódica | 42, 43 — liability de operador |
| G18 | Sem banner/informativo sobre `localStorage` (não são cookies de tracking, mas há coleta de IP pelos operadores) | 9º — tratar no aviso de privacidade; banner só se houver tracking futuro |

### ✅ Pontos conformes observados

- HTTPS em produção (Vercel) e TLS ao Neon (`sslmode=require`); segredos fora do repo (`.env.example` com placeholder).
- Queries parametrizadas (sem concatenação de SQL), e-mail único no banco.
- Sem analytics, ads, cookies de terceiros ou coleta de dados sensíveis.
- Direitos de **acesso/exportação, correção e exclusão** já existem dentro do produto (Configurações).
- Headers `nosniff`/`Referrer-Policy` no `vercel.json`; validações de cadastro no frontend.

## 7. Plano de remediação sugerido

| Horizonte | Ações |
|---|---|
| **Imediato (P0)** | Hash de senhas + reset forçado; remover `senha` de todas as respostas (DTO mínimo no seletor de membros); autenticação por token/cookie e autorização por projeto; mensagem de login genérica + rate-limit; página de Privacidade/Termos com aceite no cadastro |
| **30 dias (P1)** | Canal do titular + encarregado publicados; tabela de retenção e rotina de expurgo (incl. órfãos de `gestor` e janela de backup); inventário de operadores/transferências com regiões e DPA arquivados; auto-hospedar fonte; playbook de incidentes; regra de idade/consentimento parental se aplicável |
| **60–90 dias (P2)** | Confirmar e-mail; remover código legado/`console.log`; CORS restrito; auditoria de acessos (logs de quem acessou dados de quem); revisão trimestral deste mapeamento |

**Nota de escopo:** o backend Java legado (`futurize-backend/`) **não** está em produção
e replica os mesmos problemas (senhas em DTOs — `DadosListagemUsuario` inclui `senha`),
portanto não deve ser reativado sem aplicar as correções P0.

## 8. Correções aplicadas (pós-auditoria)

Implementado e publicado (commit da correção P0/P1):

| Gap | Correção aplicada |
|---|---|
| G01 | Senhas com **hash scrypt** (Node crypto), migração transparente no login legado; `senha` removida de todos os DTOs/respostas |
| G02 | **Autenticação por token HMAC** (7 dias) + **autorização por recurso**: gestor/membro/self conforme a operação; token de usuário excluído é revogado; 401 limpa a sessão no cliente |
| G03 | Listas e respostas enriquecidas **sem senha**; diretório de usuários só para autenticados |
| G04 | Páginas públicas **/privacidade** e **/termos**; checkbox de aceite no cadastro com **registro de versão/data no servidor** (`aceite_versao`, `aceite_em`) |
| G06 (parcial) | Exclusão de conta desvincula `projeto.gestor` antes de apagar |
| G07 (parcial) | Fonte Poppins **auto-hospedada** (sem Google Fonts); transferências Vercel/Neon informadas na Política |
| G11 | **Rate-limit de login** (5 falhas/15 min) + mensagem genérica única (anti-enumeração) |
| G12 (parcial) | Política de senha validada **no servidor** (8+ caracteres, maiúscula, minúscula, número/símbolo) e e-mail validado no servidor |
| G13/G14 | Removidos `console.log` com dados de tarefas e o código legado `users_bd` com senhas no navegador |
| G15 | **CORS restrito** à origem Vercel/localhost configurada |

**Residuais conhecidos** (documentados, pendentes de decisão/infra): confirmação de
e-mail por código (exige provedor de e-mail), e-mail do encarregado/canal formal do
titular a definir, tabela de retenção e expurgo de backups/logs dos operadores,
contratos/DPA formais de Vercel/Neon arquivados, regra de idade/consentimento
parental (art. 14) conforme o público real — e **definição da variável
`AUTH_SECRET` na Vercel** para os tokens não dependerem do fallback derivado da
`DATABASE_URL`.
