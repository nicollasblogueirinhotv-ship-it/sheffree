const sb = SUPABASE_URL && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{flowType:'pkce'}}) : null;
const entrar = () => sb.auth.signInWithOAuth({provider:'google', options:{redirectTo: location.origin + location.pathname}});
const h = (tag, props={}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e };
const NIVEIS = ['Fácil','Intermediário','Difícil'];
const tipo = f => /\.midi?$/i.test(f.name) ? 'audio/midi' : f.type;
const ext = f => ({'application/pdf':'.pdf','image/png':'.png','image/jpeg':'.jpg','audio/midi':'.mid'})[tipo(f)];
async function subir(uid, f) {
  if (!ext(f)) throw new Error('Tipo não aceito: ' + f.name);
  if (f.size > 15*1024*1024) throw new Error('Arquivo maior que 15 MB: ' + f.name);
  const path = uid + '/' + crypto.randomUUID() + ext(f);
  const {error} = await sb.storage.from('partituras').upload(path, f, {contentType: tipo(f)});
  if (error) throw error;
  return path;
}
