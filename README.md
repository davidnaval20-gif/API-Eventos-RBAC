# API REST — Eventos Acadêmicos (RBAC)
Projeto de back-end em Node.js e Express para atividade universitária.

## Executar no VS Code (terminal)
1. `node -v` e `npm -v` para conferir as ferramentas.
2. Abra esta pasta (`Arquivo > Abrir Pasta`).
3. `npm install`
4. No Windows PowerShell: `Copy-Item .env.example .env` (no CMD: `copy .env.example .env`).
5. `npm start`
6. Acesse `http://localhost:3000/api-docs` ou `http://localhost:3000/events`.

## Banco de dados
O projeto usa **PostgreSQL quando DATABASE_URL está configurada**. O script de criação automática das tabelas está em `sql/schema.sql`.
Se o laboratório não tiver PostgreSQL, usa `data.json` local apenas para **demonstração**, sem satisfazer o requisito de integração com PostgreSQL. Nunca entregue dados pessoais reais neste modo. Aponte `DATABASE_URL` para uma instância PostgreSQL para atender integralmente o requisito.

## Login inicial / segurança
Conta de desenvolvimento inicial: `admin@faculdade.local` / `Admin123!` (altere ADMIN_PASSWORD e JWT_SECRET em `.env` antes de usar fora do laboratório). Faça `POST /auth/login`, copie o `token` e envie `Authorization: Bearer SEU_TOKEN` nas rotas protegidas. `POST /users/register` sempre cria USER, independentemente do role informado. Só ADMIN pode modificar role via `PUT /users/:id`.

## Teste rápido em PowerShell (com o servidor executando)
`Invoke-RestMethod http://localhost:3000/events`
`Invoke-RestMethod -Uri http://localhost:3000/auth/login -Method Post -ContentType 'application/json' -Body '{"email":"admin@faculdade.local","password":"Admin123!"}'`
Pode testar via extensão Thunder Client do VS Code ou Postman; a coleção para importar está em `postman/colecao.json`.

## Endpoints
- POST `/users/register`, POST `/auth/login`
- GET `/users`, GET/PUT/PATCH/DELETE `/users/:id`
- GET/POST `/events`, GET/PUT/DELETE `/events/:id`
- GET/POST `/subscriptions`
- GET `/certificates/:id`

## Permissões
- Público: consultar eventos, registrar usuário.
- USER: consultar seus dados, atualizar seu perfil, inscrever-se, consultar as próprias inscrições e certificados.
- EDITOR: consultar usuários, editar apenas perfis USER próprios, criar/editar eventos, consultar todas as inscrições/certificados.
- ADMIN: todos os recursos, inclusive excluir eventos/usuários e alterar papéis.

## Organização
- `src/app.js`: endpoints, autorização, validação e Swagger
- `src/store.js`: persistência (PostgreSQL/JSON para demonstração)
- `src/server.js`: inicialização
- `sql/schema.sql`: script PostgreSQL
- `postman/colecao.json`: exemplos de requisições

## Limites
A geração de certificado é uma resposta JSON demonstrativa de inscrição, não um PDF assinado nem comprovante de presença. Swagger inclui a lista de rotas, mas ainda não detalha os corpos de todas as requisições. Trata-se de um protótipo acadêmico, não de um servidor pronto para produção. GitHub e apresentação devem ser feitos pelo estudante.
