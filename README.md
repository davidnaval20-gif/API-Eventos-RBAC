# API de Eventos Acadêmicos — RBAC (Node.js / Express / PostgreSQL)

Trabalho acadêmico de **back-end**: eventos, participantes, inscrições e comprovantes demonstrativos de inscrição. Autenticação JWT e autorização por perfis ADMIN / EDITOR / USER. Documentação Swagger/OpenAPI 1.1.0.

> **Escopo:** protótipo acadêmico, não aplicação pronta para produção. `GET /certificates/:id` devolve **JSON** de inscrição; não é um PDF assinado nem comprovação de presença. Docker consta como desafio adicional do enunciado, não foi implementado.

## Rodar no Windows (VS Code)
1. Instale Node.js LTS e abra esta pasta no VS Code.
2. Em **Terminal > Novo Terminal** (PowerShell), rode `node -v` e `npm.cmd -v`.
3. Execute `npm.cmd install` (se baixar do GitHub, use preferencialmente `npm.cmd ci` quando houver `package-lock.json`).
4. Copie `.env.example` para `.env`: `Copy-Item .env.example .env`. Configure variáveis sem revelar credenciais: no Neon abra **Connect** e copie a `DATABASE_URL` no `.env`; use `JWT_SECRET` forte. `ADMIN_PASSWORD` só vale **na criação inicial**: alterar após o ADMIN existir no banco não muda sua senha persistida.
5. Execute `npm.cmd start` e confira **Modo: PostgreSQL**; se aparecer **JSON local**, a `DATABASE_URL` não foi configurada corretamente.
6. Abra `http://localhost:3000/events` e `http://localhost:3000/api-docs`.
7. Mantenha esse terminal aberto enquanto testa; use outro terminal para executar `npm.cmd test` (testes isolados, sem Neon).

## Estrutura dos arquivos (camadas ainda em evolucao)
- `src/app.js`: rotas HTTP, JWT, autorização RBAC e validações.
- `src/store.js`: operações de persistência PostgreSQL, com JSON local apenas para demonstração.
- `src/server.js`: inicialização, tabelas e conta ADMIN inicial.
- `src/swagger.js`: documentação OpenAPI 3.0.3 (versão 1.1.0 do projeto).
- `sql/schema.sql`: tabelas `users`, `events`, `subscriptions` no PostgreSQL.
- `postman/colecao.json`: exemplos de requisições, sem senha administrativa real; **não execute exclusões com IDs históricos**.
- `test/rbac.test.js`: testes automatizados isolados de permissões e funcionalidades.

## Endpoints
| Recurso | Métodos / rotas |
|---|---|
| Autenticação | `POST /auth/login`, `POST /users/register` |
| Participantes | `GET /users`, `GET/PUT/PATCH/DELETE /users/:id` |
| Eventos | `GET/POST /events`, `GET/PUT/DELETE /events/:id` |
| Inscrições | `GET/POST /subscriptions` |
| Certificados | `GET /certificates/:id` (comprovante JSON) |

## Perfis de acesso
- **Público:** listar/consultar eventos e registrar um usuário USER.
- **USER:** consultar/editar seu perfil, inscrever-se e consultar suas inscrições/certificados.
- **EDITOR:** criar e editar eventos, listar usuários e todas as inscrições; pode editar dados de contas USER, mas não alterar papéis ou excluir eventos.
- **ADMIN:** todas as operações, inclusive excluir eventos/usuários e alterar perfis.

## Segurança antes de demonstrar
- **Não envie** `.env`, `data.json`, JWT, credenciais Neon nem `node_modules` ao GitHub.
- Se a senha do banco aparecer em qualquer captura, **redefina no Neon** e atualize somente o `.env` privado.
- Se a conta ADMIN já existe, troque sua senha via `PUT /users/:id` autenticado (ou procedimento de recuperação controlado). Trocar `ADMIN_PASSWORD` no `.env` **não atualiza** o usuário persistido.
- Rotacione `JWT_SECRET` com cuidado: todos os tokens existentes deixarão de funcionar após reiniciar.

## Para apresentação
Para a apresentacao, use Swagger e as contas de demonstracao configuradas localmente. Demo segura: `GET /events` → login → Authorize JWT → `POST /events` (novo ID) → `GET /events` → sem token `401`. Testes anteriores de RBAC no Neon mostraram `403` para USER/EDITOR sem autorização à ação.

## Testes automatizados (sem Neon)
Com Node.js instalado e dependências previamente instaladas (`npm.cmd ci`), execute `npm.cmd test`. Os testes executam num arquivo JSON TEMPORÁRIO isolado, não alteram a base Neon nem o `data.json` principal. Incluem criação, login, permissão de edição do USER por EDITOR e bloqueios RBAC. Não substituem testes no PostgreSQL.

## Estado documentado
Em 30/11/2026, foram demonstrados pelo Swagger no notebook pessoal: login ADMIN/USER/EDITOR, criação de eventos, 403 para USER e EDITOR em rotas não autorizadas, inscrição e comprovante JSON, com persistência no Neon. A presente revisão corrige a permissão de edição dos dados de contas USER pelo EDITOR e adiciona testes automatizados locais. A arquitetura de rotas concentrada em `src/app.js` ainda precisa ser mais separada em camadas para aderir estritamente à organização em camadas requerida no enunciado.


## Revisao de 01/12/2026
- 11/11 testes locais aprovados no notebook; 0 falhas.
- `GET /events` retornou quatro eventos preservados no PostgreSQL Neon apos a rotacao da senha.
- Rotas e testes atualizados devem ser publicados juntos; `.env` nunca deve ser enviado.
- Persistem limites academicos: camadas parcialmente agrupadas, certificados em JSON demonstrativo e aviso nao fatal sobre SSL.
