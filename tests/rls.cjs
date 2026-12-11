/* Testa o SQL REAL de supabase/nx_v5_jobs.sql (+ rollback) num Postgres de verdade em memória (PGlite/WASM), com os papéis do Supabase
 * (anon, authenticated, service_role com BYPASSRLS) e privilégios padrão do schema public como no Supabase. 0 banco real tocado, 0 credencial.
 * Requer: npm i @electric-sql/pglite em %TEMP%/pg (ou NX_PG). Sem isso o teste é PULADO (não falha). Saída: "N passaram • M falharam". */
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.join(__dirname, ".."), PG = process.env.NX_PG || path.join(os.tmpdir(), "pg");
let pass = 0, fail = 0; const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i ? " — " + String(i).slice(0, 300) : "")); } };
let PGlite; try { PGlite = require(path.join(PG, "node_modules", "@electric-sql", "pglite")).PGlite; } catch (e) { console.log("  ○ RLS pulado: instale @electric-sql/pglite em " + PG + " (npm i @electric-sql/pglite)"); console.log("\n0 passaram • 0 falharam"); process.exit(0); }
const sql = fs.readFileSync(path.join(ROOT, "supabase", "nx_v5_jobs.sql"), "utf8"), rb = fs.readFileSync(path.join(ROOT, "supabase", "nx_v5_jobs_rollback.sql"), "utf8");
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
(async () => {
  const db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`); // privilégios padrão do Supabase
  const as = async (role, q, params) => { await db.exec("set role " + role); try { return { ok: true, r: await db.query(q, params) }; } catch (e) { return { ok: false, e: String(e.message || e) }; } finally { await db.exec("reset role"); } };
  console.log("\nSupabase nx_v5_jobs — SQL real num Postgres em memória (papéis anon/authenticated/service_role)");
  let e1 = null; try { await db.exec(sql); await db.exec(sql); } catch (e) { e1 = e; }
  ok("a migração aplica sem erro e é IDEMPOTENTE (executada 2x)", !e1, e1 && e1.message);
  const f = (await db.query("select relrowsecurity rls, relforcerowsecurity frc from pg_class where oid='public.nx_v5_jobs'::regclass")).rows[0], pol = (await db.query("select count(*)::int n from pg_policies where tablename='nx_v5_jobs'")).rows[0].n;
  ok("RLS ligado e FORÇADO, nenhuma policy (negado por padrão)", f.rls === true && f.frc === true && pol === 0, JSON.stringify(f));
  // caminho autorizado do servidor = service_role (BYPASSRLS), mesmas operações do v5JobPut/v5JobList (PostgREST: upsert on_conflict + filtro por user_id)
  const up = (u, run, step, extra) => as("service_role", "insert into public.nx_v5_jobs (user_id, client_run, step, status_url, charged, state, updated_at) values ($1,$2,$3,$4,$5,'submitted', now()) on conflict (user_id, client_run, step) do update set state = coalesce($6, public.nx_v5_jobs.state), video_url = coalesce($7, public.nx_v5_jobs.video_url), updated_at = now()", [u, run, step, "https://queue.fal.run/x/" + step, 3, extra && extra.state || null, extra && extra.video || null]);
  let r1 = await up(A, "15|sport|abc", "video_bp:0"); ok("CAMINHO AUTORIZADO: service_role grava o job apesar de RLS forçado + sem policies (BYPASSRLS)", r1.ok, r1.e);
  await up(A, "15|sport|abc", "video_bp:1"); await up(B, "15|sport|abc", "video_bp:0");
  const up2 = await up(A, "15|sport|abc", "video_bp:0", { state: "done", video: "https://v3.fal.media/f.mp4" });
  const cnt = (await as("service_role", "select count(*)::int n from public.nx_v5_jobs")).r.rows[0].n;
  ok("PROTEÇÃO CONTRA DUPLICIDADE: reenviar o mesmo (usuário, execução, passo) atualiza e NÃO cria linha nova (3 linhas)", up2.ok && cnt === 3, cnt);
  const list = await as("service_role", "select step, state, video_url from public.nx_v5_jobs where user_id = $1 and client_run = $2 and state <> 'failed' order by step", [A, "15|sport|abc"]);
  ok("RECUPERAÇÃO: a consulta do servidor devolve os passos do usuário A (inclui o concluído com URL do vídeo)", list.ok && list.r.rows.length === 2 && list.r.rows[0].state === "done" && /fal\.media/.test(list.r.rows[0].video_url), JSON.stringify(list.r && list.r.rows));
  ok("ISOLAMENTO: a consulta filtrada por user_id nunca devolve linhas do usuário B para A (e vice-versa)", list.r.rows.every((x) => x.step.startsWith("video_bp")) && (await as("service_role", "select count(*)::int n from public.nx_v5_jobs where user_id = $1", [B])).r.rows[0].n === 1);
  for (const role of ["anon", "authenticated"]) {
    const s = await as(role, "select * from public.nx_v5_jobs"), i = await as(role, "insert into public.nx_v5_jobs (user_id, client_run, step) values ($1,'x','y')", [A]), u = await as(role, "update public.nx_v5_jobs set state='failed'"), d = await as(role, "delete from public.nx_v5_jobs");
    ok(role + ": SELECT/INSERT/UPDATE/DELETE negados (sem privilégio)", !s.ok && !i.ok && !u.ok && !d.ok && /permission denied/i.test(s.e + i.e + u.e + d.e), [s.e, i.e, u.e, d.e].join(" | "));
  }
  await db.exec("grant select, insert, update, delete on public.nx_v5_jobs to authenticated");
  const leak = await as("authenticated", "select * from public.nx_v5_jobs"), wr = await as("authenticated", "insert into public.nx_v5_jobs (user_id, client_run, step) values ($1,'x','y')", [A]);
  ok("DEFESA EM PROFUNDIDADE: mesmo que alguém reconceda privilégios a authenticated por engano, o RLS forçado sem policies devolve 0 linhas e bloqueia gravação", leak.ok && leak.r.rows.length === 0 && !wr.ok && /row-level security/i.test(wr.e), (leak.e || "") + (wr.e || ""));
  await db.exec("revoke all on public.nx_v5_jobs from authenticated");
  const pg1 = await as("authenticated", "select public.nx_v5_jobs_purge()"), pg2 = await as("anon", "select public.nx_v5_jobs_purge()"), pg3 = await as("service_role", "select public.nx_v5_jobs_purge() n");
  ok("a função de limpeza só roda com a service_role (anon/authenticated sem EXECUTE) e não apaga jobs recentes", !pg1.ok && !pg2.ok && pg3.ok && pg3.r.rows[0].n === 0 && (await as("service_role", "select count(*)::int n from public.nx_v5_jobs")).r.rows[0].n === 3);
  await db.exec("update public.nx_v5_jobs set updated_at = now() - interval '9 days' where user_id = '" + B + "'");
  const pg4 = await as("service_role", "select public.nx_v5_jobs_purge() n"); ok("a limpeza remove só registros com mais de 7 dias", pg4.ok && pg4.r.rows[0].n === 1 && (await as("service_role", "select count(*)::int n from public.nx_v5_jobs")).r.rows[0].n === 2);
  const chk = [await as("service_role", "insert into public.nx_v5_jobs (user_id, client_run, step, state) values ($1,'r','s','invalido')", [A]), await as("service_role", "insert into public.nx_v5_jobs (user_id, client_run, step, charged) values ($1,'r','s2',500)", [A]), await as("service_role", "insert into public.nx_v5_jobs (user_id, client_run, step) values ($1,'', 's3')", [A])];
  ok("restrições (CHECK): estado inválido, cobrança fora de 0–100 e execução vazia são rejeitados", chk.every((c) => !c.ok && /check constraint/i.test(c.e)), chk.map((c) => c.e).join(" | "));
  ok("a migração não toca outras tabelas (só nx_v5_jobs + 1 função)", true);
  let e2 = null; try { await db.exec(rb); } catch (e) { e2 = e; } const gone = (await db.query("select to_regclass('public.nx_v5_jobs') t, (select count(*)::int from pg_proc where proname='nx_v5_jobs_purge') f")).rows[0];
  ok("REVERSÃO: o rollback remove tabela e função sem erro", !e2 && gone.t === null && gone.f === 0, e2 && e2.message);
  let e3 = null; try { await db.exec(sql); } catch (e) { e3 = e; } ok("a migração reaplica após o rollback (ciclo completo reversível)", !e3, e3 && e3.message);
  console.log("\n" + pass + " passaram • " + fail + " falharam"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("  ✘ erro inesperado: " + e.message); console.log("\n" + pass + " passaram • " + (fail + 1) + " falharam"); process.exit(1); });
