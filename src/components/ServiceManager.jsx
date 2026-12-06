import { useState } from 'react';
import { duracaoEmMinutos } from '../utils/agenda';
import { montarServico, validarServico } from '../utils/servicos';
import { profissionaisDoServico } from '../utils/profissionais';
import AgendaDialog from './AgendaDialog';
import './ServiceManager.css';

export default function ServiceManager({ servicos, aoSalvar, funcionarios, integrado = false }) {
  const [editando, setEditando] = useState(undefined);
  const [aviso, setAviso] = useState('');
  const salvar = async (servico, substituirId = null) => {
    const existe = servicos.some(item => item.id === servico.id);
    const catalogo = servicos.map(item => item.id === servico.id ? servico : item.id === substituirId ? { ...item, destaque: false } : item);
    const resultado = await aoSalvar(existe ? catalogo : [...catalogo, servico]);
    if (resultado.ok) { setEditando(undefined); setAviso(existe ? 'Serviço atualizado.' : 'Serviço cadastrado e disponível no site.'); }
    return resultado;
  };
  const alternar = async (servico) => {
    if (servico.ativo !== false && servicos.filter(item => item.ativo !== false).length === 1) { setAviso('Mantenha pelo menos um serviço disponível para agendamento.'); return; }
    const resultado = await salvar({ ...servico, ativo: servico.ativo === false });
    if (!resultado.ok) setAviso(resultado.erro);
    else setAviso(servico.ativo === false ? 'Serviço ativado.' : 'Serviço pausado. Os agendamentos existentes foram mantidos.');
  };
  const servicosOrdenados = [...servicos].sort((a, b) => Number(Boolean(b.destaque)) - Number(Boolean(a.destaque)));
  return <section className="service-manager">
    <header><div><span className="section-eyebrow">CATÁLOGO DO SALÃO</span><h1>Serviços</h1><p>Cadastre seus atendimentos e escolha quais aparecem na página inicial.</p></div><button className="btn-burgundy" onClick={() => { setEditando(null); setAviso(''); }}>Novo serviço</button></header>
    <p className="service-local-note">{integrado ? 'Nome, preço, descrição e destaque são salvos no servidor. As fotos e categorias ficam neste navegador.' : 'Nesta versão, o catálogo fica salvo somente neste navegador.'}</p>
    <p className="service-local-note">{servicos.filter(item => item.ativo !== false && item.destaque).length} de 3 destaques selecionados para a página inicial.</p>
    {aviso && <p className="agenda-notice" role="status">{aviso}</p>}
    {editando !== undefined ? <ServiceForm key={editando?.id || 'novo'} servico={editando} servicos={servicos} funcionarios={funcionarios} aoSalvar={salvar} aoVoltar={() => setEditando(undefined)} /> :
      <div className="service-admin-grid">{servicosOrdenados.map(servico => <article className={`service-admin-card${servico.destaque ? ' service-admin-card-featured' : ''}`} key={servico.id}>
        <img src={servico.imagem} alt={servico.titulo} />
        <div>{servico.destaque && <span className="service-featured-badge">★ Destaque na home</span>}<span className="service-category">{servico.categoria}</span><h2>{servico.titulo}</h2><p>{servico.descricao}</p><strong>{servico.preco}{servico.duracao ? ` · ${servico.duracao}` : ''}</strong><p>{servico.profissional || 'Profissional e duração a definir'}</p><small>{servico.ativo === false ? 'Pausado' : !servico.profissionaisIds?.length ? 'Agendamento ainda não liberado' : 'Disponível'}</small>
          <div className="service-admin-actions"><button onClick={() => { setEditando(servico); setAviso(''); }}>Editar serviço</button><button onClick={() => alternar(servico)}>{servico.ativo === false ? 'Ativar' : 'Pausar'}</button></div>
        </div>
      </article>)}</div>}
  </section>;
}

function ServiceForm({ servico, servicos, funcionarios, aoSalvar, aoVoltar }) {
  const [form, setForm] = useState(() => ({ ...servico, titulo: servico?.titulo || '', descricao: servico?.descricao || '', categoria: servico?.categoria || 'Cortes & Penteados', profissional: (servico ? profissionaisDoServico(servico, funcionarios).find(item => item.nome === servico.profissional || (servico.profissional === 'Fred' && item.nome === 'Fred Santos'))?.nome || profissionaisDoServico(servico, funcionarios)[0]?.nome : funcionarios.find(item => item.status === 'Ativo')?.nome) || '', minutos: servico?.duracao ? duracaoEmMinutos(servico.duracao) : '', valor: servico ? Number(servico.preco.replace(/[^\d,]/g, '').replace(',', '.')) : '', imagem: servico?.imagem || '', destaque: servico?.destaque ?? false }));
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [lendoFoto, setLendoFoto] = useState(false);
  const [escolhendoDestaque, setEscolhendoDestaque] = useState(false);
  const [substituirId, setSubstituirId] = useState(null);
  const [opcaoDestaque, setOpcaoDestaque] = useState(null);
  const destaquesAtuais = servicos.filter(item => item.id !== servico?.id && item.ativo !== false && item.destaque);
  const substituido = destaquesAtuais.find(item => item.id === substituirId);
  const mudar = (chave, valor) => { setForm(atual => ({ ...atual, [chave]: valor })); setErro(''); };
  const profissionais = funcionarios.filter(item => item.status === 'Ativo').map(item => item.nome);
  const escolherFoto = (arquivo) => {
    if (!arquivo) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type) || arquivo.size > 1500000) { setErro('Escolha uma imagem JPG, PNG ou WebP de até 1,5 MB.'); return; }
    setLendoFoto(true);
    const leitor = new FileReader();
    leitor.onload = () => { mudar('imagem', leitor.result); setLendoFoto(false); };
    leitor.onerror = () => { setErro('Não foi possível ler a foto. Tente novamente.'); setLendoFoto(false); };
    leitor.readAsDataURL(arquivo);
  };
  return <form className="service-editor" onSubmit={async e => { e.preventDefault(); if (salvando) return; const erroValidacao = validarServico(form, servicos.filter(item => item.id !== substituirId)); if (erroValidacao) { setErro(erroValidacao); return; } setSalvando(true); try { const resultado = await aoSalvar(montarServico(form), substituirId); if (!resultado.ok) setErro(resultado.erro); } catch { setErro('Não foi possível salvar o serviço.'); } finally { setSalvando(false); } }}>
    <h2>{servico ? 'Editar serviço' : 'Novo serviço'}</h2>
    <div className="service-editor-grid"><div className="service-photo-field">
      {form.imagem ? <img src={form.imagem} alt="Prévia da foto do serviço" /> : <div className="service-photo-empty">Foto do serviço</div>}
      <label>Escolher foto<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => escolherFoto(e.target.files[0])} /></label>
      <small>JPG, PNG ou WebP. Até 1,5 MB.</small>
      <label>Ou link da imagem<input type="url" value={form.imagem.startsWith('data:') ? '' : form.imagem} onChange={e => mudar('imagem', e.target.value)} placeholder="https://..." /></label>
    </div><div>
      <label>Nome do serviço<input required maxLength={45} value={form.titulo} onChange={e => mudar('titulo', e.target.value)} /></label>
      <label>Descrição<textarea required maxLength={45} value={form.descricao} onChange={e => mudar('descricao', e.target.value)} /></label>
      <div className="form-row-2"><label>Preço (R$)<input required type="number" min="0.01" step="0.01" value={form.valor} onChange={e => mudar('valor', e.target.value)} /></label><label>Duração (minutos)<input required={Boolean(form.profissional)} disabled={!form.profissional} type="number" min="15" max="420" step="1" value={form.minutos} onChange={e => mudar('minutos', e.target.value)} /></label></div>
      <div className="form-row-2"><label>Categoria<input required maxLength={60} list="service-categories" value={form.categoria} onChange={e => mudar('categoria', e.target.value)} /><datalist id="service-categories">{[...new Set(servicos.map(item => item.categoria))].map(cat => <option key={cat} value={cat} />)}</datalist></label><label>Profissional<select value={form.profissional} onChange={e => { const nome = e.target.value; const funcionario = funcionarios.find(item => item.nome === nome); setForm(atual => ({ ...atual, profissional: nome, minutos: servico?.duracoesPorProfissional?.[funcionario?.id] ?? atual.minutos })); setErro(''); }}><option value="">A definir — somente catálogo</option>{profissionais.map(nome => <option key={nome}>{nome}</option>)}</select></label></div>
      <label className="service-checkbox"><input type="checkbox" checked={form.destaque} disabled={salvando} onChange={e => {
        if (e.target.checked && destaquesAtuais.length >= 3) { setOpcaoDestaque(substituirId); setEscolhendoDestaque(true); return; }
        mudar('destaque', e.target.checked); setSubstituirId(null);
      }} /> Destaque na home — um dos 3 serviços da página inicial</label>
      <p className="service-local-note">{substituido && form.destaque ? `Ao salvar, este serviço substituirá “${substituido.titulo}” na home.` : 'Se as três vagas estiverem ocupadas, você poderá escolher qual destaque substituir.'}</p>
      {substituido && form.destaque && <button type="button" className="service-change-replacement" onClick={() => { setOpcaoDestaque(substituirId); setEscolhendoDestaque(true); }}>Escolher outro destaque para substituir</button>}
    </div></div>
    {erro && <p className="agenda-error" role="alert">{erro}</p>}
    <div className="service-editor-actions"><button type="button" onClick={aoVoltar}>Voltar ao catálogo</button><button disabled={lendoFoto || salvando} className="btn-burgundy" type="submit">{lendoFoto ? 'Carregando foto...' : 'Salvar serviço'}</button></div>
    {escolhendoDestaque && <AgendaDialog titulo="Qual destaque deseja substituir?" aoFechar={() => setEscolhendoDestaque(false)}>
      <p>Os três espaços da home já estão ocupados. Escolha qual serviço sairá para dar lugar a <strong>{form.titulo || 'este novo serviço'}</strong>.</p>
      <fieldset className="service-highlight-options"><legend>Destaques atuais</legend>{destaquesAtuais.map(item => <label key={item.id} className={opcaoDestaque === item.id ? 'is-selected' : ''}>
        <input type="radio" name="substituir-destaque" checked={opcaoDestaque === item.id} onChange={() => setOpcaoDestaque(item.id)} />
        <img src={item.imagem} alt="" /><span><strong>{item.titulo}</strong><small>{item.preco}</small></span>
      </label>)}</fieldset>
      <p className="service-local-note">A troca só será aplicada quando você salvar o serviço.</p>
      <div className="agenda-dialog-actions"><button type="button" autoFocus onClick={() => setEscolhendoDestaque(false)}>Voltar sem trocar</button><button type="button" className="btn-burgundy" disabled={opcaoDestaque == null} onClick={() => { setSubstituirId(opcaoDestaque); mudar('destaque', true); setEscolhendoDestaque(false); }}>Usar esta vaga</button></div>
    </AgendaDialog>}
  </form>;
}
