// API do Futurize para Vercel Serverless Functions.
// Espelha os contratos dos controllers Spring Boot (Usuario, Projeto,
// Atividade, Alocacao_projeto, Alocacao_atividade), persistindo em
// PostgreSQL via DATABASE_URL (Neon/Vercel Postgres). Sem DATABASE_URL,
// usa armazenamento em memória (apenas para desenvolvimento local/demo).

import pg from 'pg';
import crypto from 'node:crypto';

const CONNECTION_STRING =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || '';

let pool = null;
let initPromise = null;

const mem = {
  seq: { usuario: 1, projeto: 1, atividade: 1, alocacaoProjeto: 1, alocacaoAtividade: 1 },
  usuarios: [],
  projetos: [],
  atividades: [],
  alocacoesProjeto: [],
  alocacoesAtividade: [],
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS usuario (
  id SERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha TEXT NOT NULL,
  aceite_versao TEXT,
  aceite_em TEXT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE
);
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS aceite_versao TEXT;
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS aceite_em TEXT;
CREATE TABLE IF NOT EXISTS projeto (
  id SERIAL PRIMARY KEY,
  titulo TEXT NOT NULL,
  inicio TEXT,
  encerramento TEXT,
  estado TEXT,
  gestor INTEGER,
  ativo BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS atividade (
  id SERIAL PRIMARY KEY,
  titulo TEXT NOT NULL,
  descricao TEXT,
  inicio TEXT,
  encerramento TEXT,
  estado TEXT,
  dificuldade TEXT,
  prioridade TEXT,
  tempo_execucao TEXT,
  id_projeto INTEGER REFERENCES projeto(id) ON DELETE CASCADE,
  responsavel INTEGER REFERENCES usuario(id) ON DELETE SET NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS alocacao_projeto (
  id SERIAL PRIMARY KEY,
  id_projeto INTEGER REFERENCES projeto(id) ON DELETE CASCADE,
  id_usuario INTEGER REFERENCES usuario(id) ON DELETE CASCADE,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (id_projeto, id_usuario)
);
CREATE TABLE IF NOT EXISTS alocacao_atividade (
  id SERIAL PRIMARY KEY,
  data_inicio TEXT,
  data_encerramento TEXT,
  estado TEXT,
  id_atividade INTEGER REFERENCES atividade(id) ON DELETE CASCADE,
  id_usuario INTEGER REFERENCES usuario(id) ON DELETE CASCADE
);`;

async function init() {
  if (!CONNECTION_STRING) return;
  if (pool) return;
  if (!initPromise) {
    const isLocal = /@(localhost|127\.0\.0\.1)/.test(CONNECTION_STRING);
    pool = new pg.Pool({
      connectionString: CONNECTION_STRING,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
      max: 1,
    });
    initPromise = pool.query(SCHEMA).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

const usePg = () => Boolean(CONNECTION_STRING);
export const dbMode = () => (usePg() ? 'postgresql' : 'memory');

// ---------- helpers ----------
const toInt = (v) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
};
const normDate = (v) => {
  if (v == null || v === '') return v ?? null;
  const s = String(v);
  return /^\d{4}-\d{2}-\d{2}T/.test(s) ? s.slice(0, 10) : s;
};
const refId = (...candidates) => {
  for (const c of candidates) {
    if (c == null || c === '') continue;
    if (typeof c === 'object') {
      const id = toInt(c.id);
      if (id != null) return id;
      continue;
    }
    const id = toInt(c);
    if (id != null) return id;
  }
  return null;
};
const pubUsuario = (u) =>
  u ? { id: u.id, nome: u.nome, email: u.email } : null;

// ---------- senhas (hash scrypt) e tokens de sessão (HMAC) ----------
const SCRYPT_PREFIX = 'scrypt$';
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(pw), salt, 64);
  return `${SCRYPT_PREFIX}${salt.toString('hex')}$${hash.toString('hex')}`;
}
function isHashed(stored) {
  return typeof stored === 'string' && stored.startsWith(SCRYPT_PREFIX);
}
function verifyPassword(pw, stored) {
  if (!isHashed(stored)) return String(pw) === String(stored); // legado (texto puro)
  const [, saltHex, hashHex] = stored.split('$');
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(String(pw), Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}
function validatePassword(pw) {
  if (!pw || pw.length < 8) return 'A senha precisa ter pelo menos 8 caracteres';
  if (!/[A-Z]/.test(pw)) return 'A senha precisa ter uma letra maiúscula';
  if (!/[a-z]/.test(pw)) return 'A senha precisa ter uma letra minúscula';
  if (!/[\d@#$%^&+=!_]/.test(pw)) return 'A senha precisa ter um número ou símbolo';
  return null;
}
const tokenSecret = () =>
  process.env.AUTH_SECRET ||
  (CONNECTION_STRING
    ? crypto.createHash('sha256').update(CONNECTION_STRING).digest('hex')
    : 'futurize-dev-secret-change-in-production');
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
function signToken(uid) {
  const payload = Buffer.from(JSON.stringify({ uid, exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', tokenSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
function verifyToken(token) {
  try {
    const [payload, sig] = String(token || '').split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', tokenSecret()).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || Date.now() > data.exp) return null;
    return toInt(data.uid);
  } catch {
    return null;
  }
}
// Rate-limit de login (best-effort por instância serverless)
const loginAttempts = new Map();
function loginBlocked(key) {
  const rec = loginAttempts.get(key);
  if (!rec) return false;
  rec.hits = rec.hits.filter((t) => Date.now() - t < 15 * 60 * 1000);
  return rec.hits.length >= 5;
}
function loginFailed(key) {
  const rec = loginAttempts.get(key) || { hits: [] };
  rec.hits.push(Date.now());
  loginAttempts.set(key, rec);
}
const pubProjeto = (p) =>
  p
    ? {
        id: p.id,
        titulo: p.titulo,
        inicio: p.inicio ?? null,
        encerramento: p.encerramento ?? null,
        estado: p.estado ?? null,
        gestor: p.gestor ?? null,
      }
    : null;

// ---------- repositórios (PostgreSQL) ----------
const PROJETO_JSON = `json_build_object('id',p.id,'titulo',p.titulo,'inicio',p.inicio,'encerramento',p.encerramento,'estado',p.estado,'gestor',p.gestor)`;
const USUARIO_JSON = `json_build_object('id',u.id,'nome',u.nome,'email',u.email)`;

async function pgQuery(sql, params) {
  await init();
  return pool.query(sql, params);
}

const repoPg = {
  async listUsuarios() {
    const { rows } = await pgQuery('SELECT * FROM usuario ORDER BY id');
    return rows.map(pubUsuario);
  },
  async getUsuario(id) {
    const { rows } = await pgQuery('SELECT * FROM usuario WHERE id=$1', [id]);
    return rows[0] ? pubUsuario(rows[0]) : null;
  },
  async getUsuarioByEmail(email) {
    const { rows } = await pgQuery('SELECT * FROM usuario WHERE email=$1', [email]);
    return rows[0] || null;
  },
  async createUsuario({ nome, email, senha, aceiteVersao, aceiteEm }) {
    const { rows } = await pgQuery(
      'INSERT INTO usuario (nome,email,senha,aceite_versao,aceite_em) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [nome, email, hashPassword(senha), aceiteVersao || null, aceiteEm || null]
    );
    return pubUsuario(rows[0]);
  },
  async updateUsuario(id, d) {
    const { rows: curRows } = await pgQuery('SELECT * FROM usuario WHERE id=$1', [id]);
    const cur = curRows[0];
    if (!cur) return null;
    const nextSenha =
      d.senha == null ? cur.senha : isHashed(d.senha) ? d.senha : hashPassword(d.senha);
    const { rows } = await pgQuery(
      'UPDATE usuario SET nome=$1,email=$2,senha=$3 WHERE id=$4 RETURNING *',
      [d.nome ?? cur.nome, d.email ?? cur.email, nextSenha, id]
    );
    return pubUsuario(rows[0]);
  },
  async deleteUsuario(id) {
    await pgQuery('UPDATE projeto SET gestor=NULL WHERE gestor=$1', [id]);
    await pgQuery('DELETE FROM usuario WHERE id=$1', [id]);
  },
  async listProjetosByGestor(gestor) {
    const { rows } = await pgQuery('SELECT * FROM projeto WHERE gestor=$1 ORDER BY id', [gestor]);
    return rows.map(pubProjeto);
  },
  async getProjeto(id) {
    const { rows } = await pgQuery('SELECT * FROM projeto WHERE id=$1', [id]);
    return rows[0] ? pubProjeto(rows[0]) : null;
  },
  async createProjeto(d) {
    const { rows } = await pgQuery(
      'INSERT INTO projeto (titulo,inicio,encerramento,estado,gestor) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [d.titulo, normDate(d.inicio), normDate(d.encerramento), d.estado || 'ANDAMENTO', refId(d.gestor)]
    );
    return pubProjeto(rows[0]);
  },
  async updateProjeto(id, d) {
    const cur = await repoPg.getProjeto(id);
    if (!cur) return null;
    const { rows } = await pgQuery(
      'UPDATE projeto SET titulo=$1,encerramento=$2,estado=$3 WHERE id=$4 RETURNING *',
      [d.titulo ?? cur.titulo, normDate(d.encerramento ?? cur.encerramento), d.estado ?? cur.estado, id]
    );
    return pubProjeto(rows[0]);
  },
  async deleteProjeto(id) {
    await pgQuery('DELETE FROM projeto WHERE id=$1', [id]);
  },
  async listAtividadesByProjeto(projetoId) {
    const { rows } = await pgQuery(
      `SELECT a.id,a.titulo,a.descricao,a.inicio,a.encerramento,a.estado,a.dificuldade,a.prioridade,a.tempo_execucao,a.ativo,
              ${PROJETO_JSON} AS projeto, ${USUARIO_JSON} AS responsavel
       FROM atividade a LEFT JOIN projeto p ON p.id=a.id_projeto LEFT JOIN usuario u ON u.id=a.responsavel
       WHERE a.id_projeto=$1 ORDER BY a.id`,
      [projetoId]
    );
    return rows;
  },
  async getAtividade(id) {
    const { rows } = await pgQuery(
      `SELECT a.id,a.titulo,a.descricao,a.inicio,a.encerramento,a.estado,a.dificuldade,a.prioridade,a.tempo_execucao,a.ativo,
              ${PROJETO_JSON} AS projeto, ${USUARIO_JSON} AS responsavel
       FROM atividade a LEFT JOIN projeto p ON p.id=a.id_projeto LEFT JOIN usuario u ON u.id=a.responsavel
       WHERE a.id=$1`,
      [id]
    );
    return rows[0] || null;
  },
  async createAtividade(d) {
    const { rows } = await pgQuery(
      `INSERT INTO atividade (titulo,descricao,inicio,encerramento,estado,dificuldade,prioridade,tempo_execucao,id_projeto,responsavel)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [d.titulo, d.descricao ?? null, normDate(d.inicio), normDate(d.encerramento), d.estado || 'BACKLOG',
       d.dificuldade ?? null, d.prioridade != null ? String(d.prioridade) : null, d.tempo_execucao ?? null,
       refId(d.projeto, d.projetoId, d.id_projeto), refId(d.responsavel, d.responsavelId)]
    );
    return repoPg.getAtividade(rows[0].id);
  },
  async updateAtividade(id, d) {
    const cur = await repoPg.getAtividade(id);
    if (!cur) return null;
    const { rows } = await pgQuery(
      `UPDATE atividade SET titulo=$1,descricao=$2,encerramento=$3,estado=$4,dificuldade=$5,prioridade=$6,tempo_execucao=$7,responsavel=$8 WHERE id=$9 RETURNING id`,
      [d.titulo ?? cur.titulo, d.descricao ?? cur.descricao, normDate(d.encerramento ?? cur.encerramento),
       d.estado ?? cur.estado, d.dificuldade ?? cur.dificuldade,
       d.prioridade != null && d.prioridade !== '' ? String(d.prioridade) : cur.prioridade,
       d.tempo_execucao ?? cur.tempo_execucao,
       refId(d.responsavel, d.responsavelId) ?? cur.responsavel?.id ?? null, id]
    );
    void rows;
    return repoPg.getAtividade(id);
  },
  async deleteAtividade(id) {
    await pgQuery('DELETE FROM atividade WHERE id=$1', [id]);
  },
  async listAlocacoesByProjeto(projetoId) {
    const { rows } = await pgQuery(
      `SELECT ap.id, ${PROJETO_JSON} AS projeto, ${USUARIO_JSON} AS usuario
       FROM alocacao_projeto ap LEFT JOIN projeto p ON p.id=ap.id_projeto LEFT JOIN usuario u ON u.id=ap.id_usuario
       WHERE ap.id_projeto=$1 ORDER BY ap.id`,
      [projetoId]
    );
    return rows;
  },
  async listAlocacoesByUsuario(usuarioId) {
    const { rows } = await pgQuery(
      `SELECT ap.id, ${PROJETO_JSON} AS projeto, ${USUARIO_JSON} AS usuario
       FROM alocacao_projeto ap LEFT JOIN projeto p ON p.id=ap.id_projeto LEFT JOIN usuario u ON u.id=ap.id_usuario
       WHERE ap.id_usuario=$1 ORDER BY ap.id`,
      [usuarioId]
    );
    return rows;
  },
  async createAlocacaoProjeto(projetoId, usuarioId) {
    const { rows } = await pgQuery(
      'INSERT INTO alocacao_projeto (id_projeto,id_usuario) VALUES ($1,$2) RETURNING id',
      [projetoId, usuarioId]
    );
    const list = await repoPg.listAlocacoesByProjeto(projetoId);
    return list.find((a) => a.id === rows[0].id) || { id: rows[0].id };
  },
  async deleteAlocacaoProjeto(projetoId, usuarioId) {
    await pgQuery('DELETE FROM alocacao_projeto WHERE id_projeto=$1 AND id_usuario=$2', [projetoId, usuarioId]);
  },
  async listAlocacoesAtividade() {
    const { rows } = await pgQuery(
      `SELECT aa.id,aa.data_inicio,aa.data_encerramento,aa.estado, ${USUARIO_JSON} AS usuario,
              json_build_object('id',a.id,'titulo',a.titulo) AS atividade
       FROM alocacao_atividade aa LEFT JOIN usuario u ON u.id=aa.id_usuario LEFT JOIN atividade a ON a.id=aa.id_atividade ORDER BY aa.id`
    );
    return rows;
  },
  async createAlocacaoAtividade(d) {
    const { rows } = await pgQuery(
      'INSERT INTO alocacao_atividade (data_inicio,data_encerramento,estado,id_atividade,id_usuario) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [normDate(d.data_inicio), normDate(d.data_encerramento), d.estado || 'ATIVO',
       refId(d.atividade, d.id_atividade), refId(d.usuario, d.id_usuario)]
    );
    return rows[0];
  },
};

// ---------- repositórios (memória, dev sem DATABASE_URL) ----------
const findUsuario = (id) => mem.usuarios.find((u) => u.id === toInt(id));
const findProjeto = (id) => mem.projetos.find((p) => p.id === toInt(id));
const enrichAtividade = (a) => ({
  id: a.id, titulo: a.titulo, descricao: a.descricao, inicio: a.inicio, encerramento: a.encerramento,
  estado: a.estado, dificuldade: a.dificuldade, prioridade: a.prioridade, tempo_execucao: a.tempo_execucao,
  ativo: true,
  projeto: pubProjeto(findProjeto(a.id_projeto)) || { id: a.id_projeto },
  responsavel: pubUsuario(findUsuario(a.responsavel)) || { id: a.responsavel ?? null, nome: '', email: '' },
});
const enrichAlocacao = (al) => ({
  id: al.id,
  projeto: pubProjeto(findProjeto(al.id_projeto)) || { id: al.id_projeto },
  usuario: pubUsuario(findUsuario(al.id_usuario)) || { id: al.id_usuario },
});

const repoMem = {
  async listUsuarios() { return mem.usuarios.map(pubUsuario); },
  async getUsuario(id) { const u = findUsuario(id); return u ? pubUsuario(u) : null; },
  async getUsuarioByEmail(email) { return mem.usuarios.find((u) => u.email === email) || null; },
  async createUsuario({ nome, email, senha, aceiteVersao, aceiteEm }) {
    const u = { id: mem.seq.usuario++, nome, email, senha: hashPassword(senha), aceiteVersao: aceiteVersao || null, aceiteEm: aceiteEm || null, ativo: true };
    mem.usuarios.push(u);
    return pubUsuario(u);
  },
  async updateUsuario(id, d) {
    const u = findUsuario(id);
    if (!u) return null;
    if (d.nome != null) u.nome = d.nome;
    if (d.email != null) u.email = d.email;
    if (d.senha != null) u.senha = isHashed(d.senha) ? d.senha : hashPassword(d.senha);
    return pubUsuario(u);
  },
  async deleteUsuario(id) {
    mem.projetos.forEach((p) => { if (p.gestor === toInt(id)) p.gestor = null; });
    mem.usuarios = mem.usuarios.filter((u) => u.id !== toInt(id));
  },
  async listProjetosByGestor(gestor) { return mem.projetos.filter((p) => p.gestor === toInt(gestor)).map(pubProjeto); },
  async getProjeto(id) { const p = findProjeto(id); return p ? pubProjeto(p) : null; },
  async createProjeto(d) {
    const p = { id: mem.seq.projeto++, titulo: d.titulo, inicio: normDate(d.inicio), encerramento: normDate(d.encerramento),
      estado: d.estado || 'ANDAMENTO', gestor: refId(d.gestor), ativo: true };
    mem.projetos.push(p);
    return pubProjeto(p);
  },
  async updateProjeto(id, d) {
    const p = findProjeto(id);
    if (!p) return null;
    if (d.titulo != null) p.titulo = d.titulo;
    if (d.encerramento != null) p.encerramento = normDate(d.encerramento);
    if (d.estado != null) p.estado = d.estado;
    return pubProjeto(p);
  },
  async deleteProjeto(id) {
    mem.projetos = mem.projetos.filter((p) => p.id !== toInt(id));
    mem.atividades = mem.atividades.filter((a) => a.id_projeto !== toInt(id));
    mem.alocacoesProjeto = mem.alocacoesProjeto.filter((al) => al.id_projeto !== toInt(id));
  },
  async listAtividadesByProjeto(projetoId) {
    return mem.atividades.filter((a) => a.id_projeto === toInt(projetoId)).map(enrichAtividade);
  },
  async getAtividade(id) { const a = mem.atividades.find((x) => x.id === toInt(id)); return a ? enrichAtividade(a) : null; },
  async createAtividade(d) {
    const a = { id: mem.seq.atividade++, titulo: d.titulo, descricao: d.descricao ?? null, inicio: normDate(d.inicio),
      encerramento: normDate(d.encerramento), estado: d.estado || 'BACKLOG', dificuldade: d.dificuldade ?? null,
      prioridade: d.prioridade != null ? String(d.prioridade) : null, tempo_execucao: d.tempo_execucao ?? null,
      id_projeto: refId(d.projeto, d.projetoId, d.id_projeto), responsavel: refId(d.responsavel, d.responsavelId) };
    mem.atividades.push(a);
    return enrichAtividade(a);
  },
  async updateAtividade(id, d) {
    const a = mem.atividades.find((x) => x.id === toInt(id));
    if (!a) return null;
    for (const k of ['titulo', 'descricao', 'estado', 'dificuldade', 'tempo_execucao']) if (d[k] != null) a[k] = d[k];
    if (d.encerramento != null) a.encerramento = normDate(d.encerramento);
    if (d.prioridade != null && d.prioridade !== '') a.prioridade = String(d.prioridade);
    const r = refId(d.responsavel, d.responsavelId);
    if (r != null) a.responsavel = r;
    return enrichAtividade(a);
  },
  async deleteAtividade(id) { mem.atividades = mem.atividades.filter((a) => a.id !== toInt(id)); },
  async listAlocacoesByProjeto(projetoId) {
    return mem.alocacoesProjeto.filter((al) => al.id_projeto === toInt(projetoId)).map(enrichAlocacao);
  },
  async listAlocacoesByUsuario(usuarioId) {
    return mem.alocacoesProjeto.filter((al) => al.id_usuario === toInt(usuarioId)).map(enrichAlocacao);
  },
  async createAlocacaoProjeto(projetoId, usuarioId) {
    const al = { id: mem.seq.alocacaoProjeto++, id_projeto: projetoId, id_usuario: usuarioId, ativo: true };
    mem.alocacoesProjeto.push(al);
    return enrichAlocacao(al);
  },
  async deleteAlocacaoProjeto(projetoId, usuarioId) {
    mem.alocacoesProjeto = mem.alocacoesProjeto.filter(
      (al) => !(al.id_projeto === toInt(projetoId) && al.id_usuario === toInt(usuarioId))
    );
  },
  async listAlocacoesAtividade() {
    return mem.alocacoesAtividade.map((aa) => ({
      id: aa.id, data_inicio: aa.data_inicio, data_encerramento: aa.data_encerramento, estado: aa.estado,
      usuario: pubUsuario(findUsuario(aa.id_usuario)) || { id: aa.id_usuario },
      atividade: mem.atividades.find((a) => a.id === aa.id_atividade) || { id: aa.id_atividade },
    }));
  },
  async createAlocacaoAtividade(d) {
    const aa = { id: mem.seq.alocacaoAtividade++, data_inicio: normDate(d.data_inicio),
      data_encerramento: normDate(d.data_encerramento), estado: d.estado || 'ATIVO',
      id_atividade: refId(d.atividade, d.id_atividade), id_usuario: refId(d.usuario, d.id_usuario) };
    mem.alocacoesAtividade.push(aa);
    return aa;
  },
};

const repo = () => (usePg() ? repoPg : repoMem);

// ---------- roteamento ----------
class HttpError extends Error {
  constructor(status, body) { super(String(body?.message || body)); this.status = status; this.body = body; }
}
const required = (cond, msg) => { if (!cond) throw new HttpError(400, { message: msg }); };

async function route(method, seg, body, req) {
  const R = repo();
  const [resource, a, b] = seg;
  const forbidden = () => { throw new HttpError(403, { message: 'Acesso negado' }); };

  if (!resource || resource === 'health') {
    return { status: 200, body: { ok: true, service: 'futurize-api', db: dbMode() } };
  }

  // ---- rotas públicas: cadastro e login ----
  if (resource === 'Usuario' && method === 'POST' && a === 'login') {
    const ip = req?.headers?.['x-forwarded-for'] || 'unknown';
    const key = `${String(body.email || '').toLowerCase()}|${ip}`;
    if (loginBlocked(key)) {
      throw new HttpError(429, { message: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' });
    }
    const user = body.email ? await R.getUsuarioByEmail(body.email) : null;
    if (!user || !verifyPassword(body.senha ?? '', user.senha)) {
      loginFailed(key);
      throw new HttpError(401, { message: 'E-mail ou senha incorretos' });
    }
    loginAttempts.delete(key);
    if (!isHashed(user.senha)) await R.updateUsuario(user.id, { senha: body.senha }); // migra legado
    return { status: 200, body: { token: signToken(user.id), user: pubUsuario(user) } };
  }

  if (resource === 'Usuario' && method === 'POST' && !a) {
    required(body.nome && body.email && body.senha, 'nome, email e senha são obrigatórios');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      throw new HttpError(400, { message: 'Digite um e-mail válido' });
    }
    const pwError = validatePassword(body.senha);
    if (pwError) throw new HttpError(400, { message: pwError });
    if (body.aceite !== true) {
      throw new HttpError(400, { message: 'É necessário aceitar a Política de Privacidade e os Termos de Uso' });
    }
    const dup = await R.getUsuarioByEmail(body.email);
    if (dup) throw new HttpError(409, { message: 'Este e-mail já está cadastrado' });
    const created = await R.createUsuario({
      nome: body.nome,
      email: body.email,
      senha: body.senha,
      aceiteVersao: '1.0',
      aceiteEm: new Date().toISOString(),
    });
    return { status: 201, body: { token: signToken(created.id), user: created } };
  }

  // ---- todas as demais rotas exigem autenticação ----
  const authHeader = req?.headers?.authorization || req?.headers?.Authorization || '';
  const uid = verifyToken(String(authHeader).replace(/^Bearer\s+/i, ''));
  if (uid == null) throw new HttpError(401, { message: 'Não autorizado. Faça login novamente.' });
  if (!(await R.getUsuario(uid))) {
    throw new HttpError(401, { message: 'Sessão inválida. Faça login novamente.' });
  }

  const isGestor = async (projetoId) => {
    const p = await R.getProjeto(projetoId);
    return !!p && p.gestor === uid;
  };
  const canAccessProject = async (projetoId) => {
    if (await isGestor(projetoId)) return true;
    const al = await R.listAlocacoesByProjeto(projetoId);
    return al.some((x) => x.usuario?.id === uid);
  };

  if (resource === 'Usuario') {
    if (method === 'GET' && !a) return { status: 200, body: await R.listUsuarios() };
    if (method === 'PUT') {
      if (toInt(body.id) !== uid) forbidden();
      if (body.senha != null) {
        const pwError = validatePassword(body.senha);
        if (pwError) throw new HttpError(400, { message: pwError });
      }
      return { status: 200, body: await R.updateUsuario(body.id, body) };
    }
    if (method === 'DELETE' && a) {
      if (toInt(a) !== uid) forbidden();
      await R.deleteUsuario(a);
      return { status: 200, body: { ok: true } };
    }
  }

  if (resource === 'Projeto') {
    if (method === 'POST') {
      required(body.titulo, 'titulo é obrigatório');
      const gestor = refId(body.gestor) ?? uid;
      if (gestor !== uid) forbidden();
      return { status: 200, body: await R.createProjeto({ ...body, gestor: uid }) };
    }
    if (method === 'GET' && a === 'porUsuario') {
      if (toInt(b) !== uid) forbidden();
      return { status: 200, body: await R.listProjetosByGestor(b) };
    }
    if (method === 'PUT' && a) {
      if (!(await isGestor(a))) forbidden();
      return { status: 200, body: await R.updateProjeto(a, body) };
    }
    if (method === 'DELETE' && a) {
      if (!(await isGestor(a))) forbidden();
      await R.deleteProjeto(a);
      return { status: 200, body: { ok: true } };
    }
  }

  if (resource === 'Atividade') {
    if (method === 'POST') {
      required(body.titulo, 'titulo é obrigatório');
      const pid = refId(body.projeto, body.projetoId, body.id_projeto);
      if (pid == null || !(await canAccessProject(pid))) forbidden();
      return { status: 200, body: await R.createAtividade(body) };
    }
    if (method === 'GET' && a) {
      if (!(await canAccessProject(a))) forbidden();
      return { status: 200, body: await R.listAtividadesByProjeto(a) };
    }
    if (method === 'PUT' && a) {
      const act = await R.getAtividade(a);
      if (!act || !(await canAccessProject(act.projeto?.id))) forbidden();
      return { status: 200, body: await R.updateAtividade(a, body) };
    }
    if (method === 'DELETE' && a) {
      const act = await R.getAtividade(a);
      if (!act || !(await canAccessProject(act.projeto?.id))) forbidden();
      await R.deleteAtividade(a);
      return { status: 200, body: { ok: true } };
    }
  }

  if (resource === 'Alocacao_projeto') {
    if (method === 'POST') {
      const projetoId = refId(body.projeto, body.projetoId, body.id_projeto);
      const usuarioId = refId(body.usuario, body.usuarioId, body.id_usuario);
      required(projetoId != null && usuarioId != null, 'projeto e usuario são obrigatórios');
      if (!(await isGestor(projetoId))) forbidden();
      const existing = (await R.listAlocacoesByProjeto(projetoId)).find((al) => al.usuario?.id === usuarioId);
      if (existing) {
        return { status: 409, body: { message: `Já existe uma alocação com o mesmo projeto (${projetoId}) e usuário (${usuarioId}).` } };
      }
      return { status: 201, body: await R.createAlocacaoProjeto(projetoId, usuarioId) };
    }
    if (method === 'GET' && a === 'porUser') {
      if (toInt(b) !== uid) forbidden();
      return { status: 200, body: await R.listAlocacoesByUsuario(b) };
    }
    if (method === 'GET' && a) {
      if (!(await canAccessProject(a))) forbidden();
      return { status: 200, body: await R.listAlocacoesByProjeto(a) };
    }
    if (method === 'DELETE' && a && b) {
      if (!(await isGestor(a)) && toInt(b) !== uid) forbidden();
      await R.deleteAlocacaoProjeto(a, b);
      return { status: 200, body: { ok: true } };
    }
    if (method === 'PUT') return { status: 200, body: { ok: true } };
  }

  if (resource === 'Alocacao_atividade') {
    if (method === 'POST') return { status: 200, body: await R.createAlocacaoAtividade(body) };
    if (method === 'GET') return { status: 200, body: await R.listAlocacoesAtividade() };
    if (method === 'PUT') return { status: 200, body: { ok: true } };
    if (method === 'DELETE' && a) return { status: 200, body: { ok: true } };
  }

  if (resource === 'Comentario' && method === 'POST') {
    return { status: 200, body: { ok: true } };
  }

  throw new HttpError(404, { message: `Rota não encontrada: ${method} /${seg.join('/')}` });
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return req.body;
}

function segmentsFrom(req) {
  const raw = req.query?.path ?? req.query?.p ?? '';
  if (raw) return String(raw).split('/').filter(Boolean).map(decodeURIComponent);
  const url = new URL(req.url || '/', 'http://localhost');
  return url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
}

function allowedOrigin(req) {
  const origin = req?.headers?.origin;
  if (!origin) return null;
  if (process.env.ALLOWED_ORIGIN && origin === process.env.ALLOWED_ORIGIN) return origin;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return origin;
  return null;
}

export default async function handler(req, res) {
  const origin = allowedOrigin(req);
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  try {
    const seg = segmentsFrom(req);
    const { status, body } = await route(req.method, seg, parseBody(req), req);
    if (typeof body === 'string') {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.status(status).send(body);
    }
    return res.status(status).json(body ?? { ok: true });
  } catch (err) {
    if (err instanceof HttpError) {
      if (typeof err.body === 'string') {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        return res.status(err.status).send(err.body);
      }
      return res.status(err.status).json(err.body);
    }
    console.error('[futurize-api]', err);
    return res.status(500).json({ message: 'Erro interno do servidor', error: String(err?.message || err) });
  }
}
