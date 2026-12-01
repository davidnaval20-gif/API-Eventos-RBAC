// Documentacao OpenAPI do projeto de eventos academicos (atividade RBAC).
// Este arquivo apenas descreve a API: nao modifica regras de negocio.
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema, example) => ({
  content: { 'application/json': { schema, ...(example ? { example } : {}) } }
});
const response = (description, schema, example) => ({
  description,
  ...(schema ? json(schema, example) : {})
});
const error = { type: 'object', properties: { error: { type: 'string' } } };
const defaultErrors = {
  400: response('Dados invalidos', error),
  401: response('Nao autenticado ou token invalido', error),
  403: response('Perfil sem permissao', error),
  404: response('Registro nao encontrado', error),
  409: response('Registro duplicado ou conflito', error),
  500: response('Erro interno do servidor', error)
};
const bearer = [{ bearerAuth: [] }];
const body = (schema, example) => ({ required: true, ...json(schema, example) });
const idParam = { name: 'id', in: 'path', required: true, description: 'Identificador numerico', schema: { type: 'integer', minimum: 1 } };
const ok = (schema, description = 'Sucesso') => ({ 200: response(description, schema), ...defaultErrors });
const created = (schema) => ({ 201: response('Criado com sucesso', schema), ...defaultErrors });

const schemas = {
  Error: error,
  User: { type: 'object', required: ['id', 'name', 'email', 'role'], properties: {
    id: { type: 'integer', example: 2 }, name: { type: 'string', example: 'Aluno Teste' },
    email: { type: 'string', format: 'email', example: 'aluno@exemplo.com' },
    role: { type: 'string', enum: ['ADMIN', 'EDITOR', 'USER'], example: 'USER' }
  } },
  RegisterRequest: { type: 'object', required: ['name', 'email', 'password'], properties: {
    name: { type: 'string', example: 'Aluno Teste' },
    email: { type: 'string', format: 'email', example: 'aluno@exemplo.com' },
    password: { type: 'string', format: 'password', minLength: 6, example: 'SenhaExemplo123!' }
  } },
  LoginRequest: { type: 'object', required: ['email', 'password'], properties: {
    email: { type: 'string', format: 'email', example: 'admin@faculdade.local' },
    password: { type: 'string', format: 'password', example: 'SUA_SENHA_LOCAL' }
  } },
  LoginResponse: { type: 'object', properties: {
    token: { type: 'string', description: 'JWT valido por 2 horas' }, user: ref('User')
  } },
  UpdateUser: { type: 'object', properties: {
    name: { type: 'string', example: 'Aluno Atualizado' },
    email: { type: 'string', format: 'email' },
    password: { type: 'string', format: 'password', minLength: 6 },
    role: { type: 'string', enum: ['ADMIN', 'EDITOR', 'USER'], description: 'So ADMIN pode alterar o papel' }
  } },
  EventInput: { type: 'object', required: ['title', 'date'], properties: {
    title: { type: 'string', example: 'Workshop de Back-End' },
    description: { type: 'string', example: 'Evento academico' },
    date: { type: 'string', description: 'Data no formato AAAA-MM-DD', example: '2026-11-25' }
  } },
  Event: { type: 'object', required: ['id', 'title', 'date'], properties: {
    id: { type: 'integer', example: 1 }, title: { type: 'string', example: 'Workshop de Back-End' },
    description: { type: 'string', example: 'Evento academico' }, date: { type: 'string', example: '2026-11-25' }
  } },
  EventList: { type: 'object', properties: {
    total: { type: 'integer', example: 1 }, page: { type: 'integer', example: 1 },
    items: { type: 'array', items: ref('Event') }
  } },
  SubscriptionInput: { type: 'object', required: ['event_id'], properties: {
    event_id: { type: 'integer', example: 1 },
    user_id: { type: 'integer', example: 2, description: 'Opcional para ADMIN e EDITOR; USER so inscreve a si mesmo' }
  } },
  Subscription: { type: 'object', properties: {
    id: { type: 'integer', example: 1 }, user_id: { type: 'integer', example: 2 },
    event_id: { type: 'integer', example: 1 }
  } },
  Certificate: { type: 'object', description: 'Comprovante demonstrativo de INSCRICAO em JSON; nao e PDF nem confirma presenca', properties: {
    certificate_id: { type: 'string', example: 'CERT-1' },
    participant: { type: 'string', example: 'Aluno Teste' },
    event: { type: 'string', example: 'Workshop de Back-End' },
    event_date: { type: 'string', example: '2026-11-25' },
    message: { type: 'string' }, notice: { type: 'string' }
  } },
  Message: { type: 'object', properties: { message: { type: 'string', example: 'Removido' } } }
};

const doc = {
  openapi: '3.0.3',
  info: {
    title: 'API de Eventos Academicos - RBAC', version: '1.1.0',
    description: 'Projeto academico Node.js + Express + PostgreSQL. Login JWT; perfis ADMIN, EDITOR e USER. Rotas protegidas exigem Authorize com Bearer JWT. Certificados retornam JSON demonstrativo, nao PDF.'
  },
  servers: [{ url: 'http://localhost:3000', description: 'Ambiente local' }],
  tags: [
    { name: 'Autenticacao', description: 'Login e cadastro' },
    { name: 'Participantes', description: 'CRUD e autorizacao dos usuarios' },
    { name: 'Eventos', description: 'CRUD de eventos academicos' },
    { name: 'Inscricoes', description: 'Inscricao e consulta' },
    { name: 'Certificados', description: 'Comprovante JSON de inscricao' }
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas
  },
  paths: {
    '/auth/login': {
      post: { tags: ['Autenticacao'], summary: 'Autenticar e obter token JWT',
        requestBody: body(ref('LoginRequest')),
        responses: { 200: response('JWT e usuario autenticado', ref('LoginResponse')), ...defaultErrors } }
    },
    '/users/register': {
      post: { tags: ['Autenticacao'], summary: 'Cadastrar participante publico, sempre com perfil USER',
        description: 'O papel informado pelo cliente e ignorado; novo cadastro recebe USER.',
        requestBody: body(ref('RegisterRequest')),
        responses: created(ref('User')) }
    },
    '/users': {
      get: { tags: ['Participantes'], summary: 'Listar participantes (ADMIN/EDITOR)', security: bearer,
        responses: ok({ type: 'array', items: ref('User') }) }
    },
    '/users/{id}': {
      get: { tags: ['Participantes'], summary: 'Consultar participante', description: 'USER so consulta o proprio perfil.',
        security: bearer, parameters: [idParam], responses: ok(ref('User')) },
      put: { tags: ['Participantes'], summary: 'Atualizar participante (PUT)',
        description: 'ADMIN pode editar usuarios e papeis; EDITOR pode editar dados de contas USER; USER pode editar apenas o proprio perfil. Somente ADMIN altera papeis.',
        security: bearer, parameters: [idParam], requestBody: body(ref('UpdateUser')),
        responses: ok(ref('User')) },
      patch: { tags: ['Participantes'], summary: 'Atualizar participante (PATCH)',
        description: 'Mesmas regras de autorizacao do PUT.',
        security: bearer, parameters: [idParam], requestBody: body(ref('UpdateUser')),
        responses: ok(ref('User')) },
      delete: { tags: ['Participantes'], summary: 'Excluir participante (ADMIN)',
        description: 'ADMIN nao pode excluir a propria conta.',
        security: bearer, parameters: [idParam], responses: ok(ref('Message')) }
    },
    '/events': {
      get: { tags: ['Eventos'], summary: 'Listar eventos - rota publica',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Busca parcial no titulo' },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } }
        ], responses: ok(ref('EventList')) },
      post: { tags: ['Eventos'], summary: 'Criar evento (ADMIN/EDITOR)', security: bearer,
        requestBody: body(ref('EventInput')), responses: created(ref('Event')) }
    },
    '/events/{id}': {
      get: { tags: ['Eventos'], summary: 'Consultar evento por ID - rota publica',
        parameters: [idParam], responses: ok(ref('Event')) },
      put: { tags: ['Eventos'], summary: 'Editar evento (ADMIN/EDITOR)', security: bearer,
        parameters: [idParam], requestBody: body(ref('EventInput')),
        responses: ok(ref('Event')) },
      delete: { tags: ['Eventos'], summary: 'Excluir evento (ADMIN)', security: bearer,
        parameters: [idParam], responses: ok(ref('Message')) }
    },
    '/subscriptions': {
      get: { tags: ['Inscricoes'], summary: 'Consultar inscricoes (ADMIN/EDITOR todas; USER apenas as proprias)',
        security: bearer, responses: ok({ type: 'array', items: ref('Subscription') }) },
      post: { tags: ['Inscricoes'], summary: 'Inscrever-se em evento (usuario autenticado)', security: bearer,
        requestBody: body(ref('SubscriptionInput')), responses: created(ref('Subscription')) }
    },
    '/certificates/{id}': {
      get: { tags: ['Certificados'], summary: 'Obter comprovante JSON de inscricao',
        description: 'O id e da INSCRICAO, nao do evento. USER so consulta as proprias inscricoes. Nao e certificado PDF nem comprovante de presenca.',
        security: bearer, parameters: [idParam], responses: ok(ref('Certificate')) }
    }
  }
};
module.exports = doc;
