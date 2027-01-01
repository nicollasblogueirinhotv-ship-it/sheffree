// Área "Enviar partitura" e partituras aprovadas
const area = document.getElementById('enviar');
let relogio = 0;
async function carregarAprovadas() {
  if (!sb) return [];
  const {data, error} = await sb.from('envios').select('*').eq('status','aprovada').limit(1000);
  if (error || !data.length) return [];
  const paths = data.flatMap(e => [e.path, e.midi_path]).filter(Boolean);
  const {data: links} = await sb.storage.from('partituras').createSignedUrls(paths, 86400);
  const url = Object.fromEntries((links || []).map(l => [l.path, l.signedUrl]));
  return data.filter(e => url[e.path]).map(e => ({n:'e'+e.id, c:e.compositor, t:e.titulo, l:e.nivel, s:0, p:null,
    u:true, f:url[e.path], midi:url[e.midi_path], ext:e.path.slice(e.path.lastIndexOf('.'))}));
}
async function painelEnvio() {
  clearInterval(relogio);
  const titulo = h('h2', {textContent:'Enviar partitura'});
  if (!sb) return area.replaceChildren(titulo, h('p', {className:'mut', textContent:'Os envios ainda não foram configurados.'}));
  const {data:{session}} = await sb.auth.getSession();
  if (!session) return area.replaceChildren(titulo, h('p', {textContent:'Entre com sua conta Google para enviar partituras.'}),
    h('button', {className:'pri', textContent:'Entrar com o Google', onclick:entrar}));
  const uid = session.user.id, msg = h('p', {role:'status'}), lista = h('div'), minhas = h('div');
  const arquivos = h('input', {type:'file', multiple:true, accept:'.pdf,.png,.jpg,.jpeg,.mid,.midi'});
  const direito = h('input', {type:'checkbox'});
  const botao = h('button', {className:'pri', textContent:'Enviar para aprovação', disabled:true});
  let itens = [], falta = 0, ocupado = false;
  const atualizar = () => { botao.disabled = ocupado || falta > 0 || !itens.length || !direito.checked;
    botao.textContent = falta > 0 ? `Espere ${Math.floor(falta/60)}:${String(falta%60).padStart(2,'0')}` : 'Enviar para aprovação' };
  async function contar() { clearInterval(relogio); const {data} = await sb.rpc('falta'); const fim = Date.now() + (data||0)*1000;
    const passo = () => { falta = Math.max(0, Math.ceil((fim - Date.now())/1000)); atualizar(); if (!falta) clearInterval(relogio) };
    relogio = setInterval(passo, 500); passo() }
  async function verMinhas() { const {data} = await sb.from('envios').select('titulo,status').eq('user_id', uid).order('criado', {ascending:false}).limit(30);
    minhas.replaceChildren(h('h3', {textContent:'Meus envios'}), ...(data?.length ? data.map(e => h('p', {textContent:`${e.titulo}: ${e.status}`})) : [h('p', {className:'mut', textContent:'Nenhum envio ainda.'})])) }
  arquivos.onchange = () => {
    const fs = [...arquivos.files], base = f => f.name.replace(/\.[^.]+$/,'');
    const midis = Object.fromEntries(fs.filter(f => tipo(f)==='audio/midi').map(f => [base(f).toLowerCase(), f]));
    const docs = fs.filter(f => tipo(f)!=='audio/midi').slice(0,20);
    itens = docs.map(f => ({f, midi: midis[base(f).toLowerCase()] || (docs.length===1 ? Object.values(midis)[0] : null),
      t: h('input', {value: base(f).slice(0,120), maxLength:120, ariaLabel:'Nome da música'}),
      c: h('input', {placeholder:'Compositor', maxLength:80, ariaLabel:'Compositor'}),
      l: h('select', {ariaLabel:'Nível'}, ...NIVEIS.map((n,i) => new Option(n,i)))}));
    lista.replaceChildren(...itens.map(i => h('div', {className:'row'}, h('b', {textContent: i.f.name + (i.midi?' + MIDI':'')}), i.t, i.c, i.l)));
    atualizar() };
  direito.onchange = atualizar;
  botao.onclick = async () => {
    if (itens.some(i => !i.t.value.trim() || !i.c.value.trim())) return msg.textContent = 'Preencha o nome e o compositor de todas.';
    ocupado = true; atualizar(); msg.textContent = 'Enviando…';
    try { const env = [];
      for (const i of itens) env.push({titulo:i.t.value, compositor:i.c.value, nivel:+i.l.value, path: await subir(uid, i.f), midi_path: i.midi ? await subir(uid, i.midi) : null});
      const {error} = await sb.rpc('enviar', {itens: env}); if (error) throw error;
      itens = []; arquivos.value = ''; lista.replaceChildren(); msg.textContent = 'Enviado! Ficou pendente até ser aprovado.'; verMinhas() }
    catch (e) { msg.textContent = 'Não deu para enviar: ' + e.message }
    ocupado = false; await contar() };
  area.replaceChildren(titulo, h('p', {className:'mut', textContent:`Conectado como ${session.user.email}. PDF, PNG ou JPG (até 20 de uma vez, 15 MB cada). Para ter som, junte um MIDI com o mesmo nome.`}),
    arquivos, lista, h('label', {className:'row'}, direito, ' Tenho o direito de compartilhar (domínio público, licença livre ou é minha).'),
    botao, msg, h('button', {textContent:'Sair', onclick: async () => { await sb.auth.signOut(); painelEnvio() }}), minhas);
  verMinhas(); contar();
}
painelEnvio();
