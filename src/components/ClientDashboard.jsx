import { useState } from "react";
import "./ClientDashboard.css";
import CancelBookingDialog from "./CancelBookingDialog";
import LoyaltyCard from "./LoyaltyCard";
import ClientOverview from "./ClientOverview";
import { dataLocal, formatarData, horarioFinal, podeCancelar, separarAgendamentos } from "../utils/agenda";
import { nomeValido, emailValido, limparNome, validarDependente } from "../utils/cadastro";
import { useAgora } from "../hooks/useAgora";

export default function ClientDashboard({
  abaInicial = 'inicio',
  integrado = false,
  aoIrParaAgendamento,
  aoSair,
  agendamentos,
  cancelarAgendamento,
  perfilCliente,
  aoSalvarPerfil,
  dependentes,
  setDependentes,
  aoCadastrarDependente,
}) {
  const agora = useAgora();
  const grupos = separarAgendamentos(agendamentos, agora);
  const [senhaConfirmacao, setSenhaConfirmacao] = useState('');
  const [erroPerfil, setErroPerfil] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [cancelando, setCancelando] = useState(null);
  const [avisoCancelamento, setAvisoCancelamento] = useState("");
  const [abaAtiva, setAbaAtiva] = useState(abaInicial);

  const lista = abaAtiva === 'historico' ? grupos.historico : grupos.abertos;

  // Estado do perfil do usuário editável
  const [nomeUsuario, setNomeUsuario] = useState(perfilCliente.nome);
  const [fotoPerfil, setFotoPerfil] = useState(perfilCliente.foto);
  const [telefone, setTelefone] = useState(perfilCliente.telefone);
  const [email, setEmail] = useState(perfilCliente.email);
  const [perfilSalvo, setPerfilSalvo] = useState(false);

  // Estado de Dependentes
  const [novoNomeDep, setNovoNomeDep] = useState("");
  const [novoParentesco, setNovoParentesco] = useState("Filho(a)");
  const [novoNascimentoDep, setNovoNascimentoDep] = useState('');
  const [erroDependente, setErroDependente] = useState('');
  const [avisoDependente, setAvisoDependente] = useState('');
  const [salvandoDependente, setSalvandoDependente] = useState(false);

  const adicionarDependente = async (e) => {
    e.preventDefault();
    if (salvandoDependente) return;
    const dados = { nome: novoNomeDep.trim(), parentesco: novoParentesco, dataNascimento: novoNascimentoDep };
    const problema = validarDependente(dados);
    if (problema) { setErroDependente(problema); return; }
    setSalvandoDependente(true); setErroDependente(''); setAvisoDependente('');
    try {
      if (integrado) { const resultado = await aoCadastrarDependente(dados); if (!resultado.ok) { setErroDependente(resultado.erro); return; } }
      else setDependentes([...dependentes, { id: Date.now(), ...dados }]);
      setNovoNomeDep(''); setNovoNascimentoDep(''); setAvisoDependente('Dependente cadastrado. Você já pode selecioná-lo no agendamento.');
    } catch { setErroDependente('Não foi possível cadastrar o dependente. Tente novamente.'); }
    finally { setSalvandoDependente(false); }
  };

  const removerDependente = (id) => {
    setDependentes(dependentes.filter((dep) => dep.id !== id));
  };

  return (
    <div className="client-dashboard" style={styles.dashboardLayout}>
      {/* MENU LATERAL ESQUERDO */}
      <aside className="client-sidebar" style={styles.sidebar}>
        <div style={styles.sidebarSection}>
          <span style={styles.sidebarCategory}>MINHA CONTA</span>
          <button aria-current={abaAtiva === 'inicio' ? 'page' : undefined} onClick={() => setAbaAtiva('inicio')} style={abaAtiva === 'inicio' ? styles.sidebarItemActive : styles.sidebarItem}>Início</button>
          <button onClick={aoIrParaAgendamento} style={styles.sidebarItem}>Agendar atendimento</button>
          <button
            aria-current={abaAtiva === "agendamentos" ? "page" : undefined}
            onClick={() => setAbaAtiva("agendamentos")}
            style={
              abaAtiva === "agendamentos"
                ? styles.sidebarItemActive
                : styles.sidebarItem
            }
          >
            Meus agendamentos
          </button>
          <button aria-current={abaAtiva === 'historico' ? 'page' : undefined} onClick={() => setAbaAtiva('historico')} style={abaAtiva === 'historico' ? styles.sidebarItemActive : styles.sidebarItem}>Histórico</button>
          <button aria-current={abaAtiva === 'fidelidade' ? 'page' : undefined} onClick={() => setAbaAtiva('fidelidade')} style={abaAtiva === 'fidelidade' ? styles.sidebarItemActive : styles.sidebarItem}>Programa de fidelidade</button>
          <button
            aria-current={abaAtiva === "perfil" ? "page" : undefined}
            onClick={() => setAbaAtiva("perfil")}
            style={
              abaAtiva === "perfil"
                ? styles.sidebarItemActive
                : styles.sidebarItem
            }
          >
            Perfil e dependentes
          </button>
        </div>

        <button onClick={aoSair} style={styles.sidebarLogout}>
          Sair da conta
        </button>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <div className="client-content" style={styles.mainContent}>
        {abaAtiva === 'inicio' && <ClientOverview nome={nomeUsuario} agendamentos={agendamentos} agora={agora} aoAgendar={aoIrParaAgendamento} aoVerAgendamentos={() => setAbaAtiva('agendamentos')} />}
        {abaAtiva === 'fidelidade' && <div><h1 style={styles.pageTitle}>Programa de fidelidade</h1><LoyaltyCard agendamentos={agendamentos} agora={agora} /></div>}
        {/* ================= ABA 1: AGENDAMENTOS ================= */}
        {["agendamentos", "historico"].includes(abaAtiva) && (
          <div>
            <div className="client-header" style={styles.topHeaderRow}>
              <div>
                <span style={styles.kicker}>MINHA CONTA</span>
                <h1 style={styles.pageTitle}>{abaAtiva === "historico" ? "Histórico de agendamentos" : "Meus agendamentos"}</h1>
                <p style={styles.pageSubtitle}>
                  {abaAtiva === "historico" ? "Consulte seus atendimentos anteriores e cancelamentos." : "Seus próximos atendimentos e horários em aberto."}
                </p>
              </div>

              <button onClick={aoIrParaAgendamento} className="btn-burgundy">
                + Novo agendamento
              </button>
            </div>

            {avisoCancelamento && <p className="agenda-notice" role="status">{avisoCancelamento}</p>}
            <div
              className="client-card client-appointments"
              style={styles.card}
            >
              <div className="client-card-header">
                <h2 style={styles.cardHeading}>{abaAtiva === "historico" ? "Atendimentos anteriores" : "Agendamentos em aberto"}</h2>
                <span className="client-count">
                  {lista.length}{" "}
                  {lista.length === 1 ? "agendamento" : "agendamentos"}
                </span>
              </div>

              {lista.length === 0 ? (
                <div style={styles.emptyBox}>
                  <p style={styles.emptyText}>
                    {abaAtiva === "historico" ? "Seu histórico ainda está vazio." : "Você não possui agendamentos em aberto."}
                  </p>
                  <button onClick={aoIrParaAgendamento} style={styles.linkBtn}>
                    Fazer meu primeiro agendamento →
                  </button>
                </div>
              ) : (
                <div style={styles.listContainer}>
                  {lista.map((item) => (
                    <div
                      key={item.id}
                      className="client-booking"
                      style={styles.bookingItem}
                    >
                      <div
                        className="client-booking-date"
                        aria-label={`Data: ${item.data}`}
                      >
                        <strong>{item.data.split("/")[0]}</strong>
                        <span>
                          {
                            [
                              "JAN",
                              "FEV",
                              "MAR",
                              "ABR",
                              "MAI",
                              "JUN",
                              "JUL",
                              "AGO",
                              "SET",
                              "OUT",
                              "NOV",
                              "DEZ",
                            ][Number(item.data.split("/")[1]) - 1]
                          }
                        </span>
                      </div>
                      <div style={styles.bookingInfo}>
                        <span style={styles.serviceTitle}>{item.servico}</span>
                        <span style={styles.bookingDetails}>Atendimento para: <strong>{item.pessoaAtendida || perfilCliente.nome}</strong></span>
                        <span style={styles.bookingDetails}>
                          Profissional: <strong>{item.profissional}</strong>
                        </span>
                        <span style={styles.bookingDetails}>
                          {item.data} · {item.horario} às {horarioFinal(item.horario, item.duracao)}
                        </span>
                      </div>

                      <strong className="client-booking-price">
                        {item.valor}
                      </strong>
                      <div
                        className="client-booking-actions"
                        style={styles.bookingActions}
                      >
                        <span
                          style={
                            item.status === "Cancelado" || item.status === "Concluído"
                              ? { ...styles.statusWaiting, backgroundColor: 'var(--bg-cream-strong)', color: 'var(--text-muted)' }
                              : item.status === "Confirmado"
                              ? styles.statusConfirmed
                              : styles.statusWaiting
                          }
                        >
                          {item.status}
                        </span>
                        {podeCancelar(item, agora) && <button
                          onClick={() => { setAvisoCancelamento(""); setCancelando(item); }}
                          style={styles.cancelBtn}
                        >
                          Cancelar
                        </button>}
                        {item.status === "Cancelado" && <span className="agenda-status-note">{item.canceladoPor === "admin" ? "Cancelado pelo salão" : item.canceladoPor === "cliente" ? "Cancelado por você" : "Agendamento cancelado"}{item.motivoCancelamento ? `: ${item.motivoCancelamento}` : ""}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= ABA 2: MEU PERFIL E DEPENDENTES ================= */}
        {abaAtiva === "perfil" && (
          <div>
            <div className="client-header" style={styles.topHeaderRow}>
              <div>
                <span style={styles.kicker}>CONFIGURAÇÕES</span>
                <h1 style={styles.pageTitle}>Perfil e dependentes</h1>
                <p style={styles.pageSubtitle}>
                  Atualize sua foto, dados pessoais e gerencie seus dependentes.
                </p>
              </div>
            </div>

            <div className={`client-profile-grid ${integrado ? "client-integrated-profile" : ""}`} style={styles.profileGrid}>
              {/* Card de Dados Pessoais e Foto */}
              <form
                className="client-card"
                style={styles.card}
                onChange={() => setPerfilSalvo(false)}
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (salvando) return;
                  if (!nomeValido(nomeUsuario) || !emailValido(email) || !/^\d{11}$/.test(telefone.replace(/\D/g, ''))) { setErroPerfil('Confira seu nome, e-mail e WhatsApp com DDD e 11 dígitos.'); return; }
                  setSalvando(true); setErroPerfil('');
                  try { const resultado = await aoSalvarPerfil({
                    nome: nomeUsuario.trim(),
                    telefone: telefone.trim(),
                    email: email.trim(),
                    foto: fotoPerfil, senha: senhaConfirmacao,
                  });
                  if (resultado?.ok === false) { setErroPerfil(resultado.erro); return; }
                  setPerfilSalvo(true); setSenhaConfirmacao('');
                  } catch { setErroPerfil('Não foi possível salvar o perfil.'); } finally { setSalvando(false); }
                }}
              >
                <h2 style={styles.cardHeading}>Dados Pessoais</h2>{erroPerfil && <p className="agenda-error" role="alert">{erroPerfil}</p>}{integrado && <label style={styles.label}>Senha atual para confirmar as alterações<input className="auth-input" type="password" required value={senhaConfirmacao} onChange={e => setSenhaConfirmacao(e.target.value)} autoComplete="current-password" /></label>}

                <div className="client-avatar-row" style={styles.avatarEditRow}>
                  <img
                    src={fotoPerfil}
                    alt={nomeUsuario}
                    style={styles.bigAvatar}
                  />
                  <div style={{ flex: 1 }}>
                    <label htmlFor="client-photo" style={styles.label}>
                      Link da foto (URL)
                    </label>
                    <input
                      id="client-photo"
                      disabled={integrado}
                      type="text"
                      value={fotoPerfil}
                      onChange={(e) => setFotoPerfil(e.target.value)}
                      className="auth-input"
                      placeholder="Cole o link da sua foto aqui"
                    />
                    <span style={styles.hintText}>
                      {integrado ? "A troca de foto ficará disponível em breve." : "Você pode colar o link de uma imagem da internet."}
                    </span>
                  </div>
                </div>

                <div className="form-row-2" style={styles.fieldGroup}>
                  <div>
                    <label htmlFor="client-name" style={styles.label}>
                      Seu nome
                    </label>
                    <input
                      id="client-name"
                      required
                      pattern=".*\S.*"
                      type="text"
                      value={nomeUsuario}
                      onChange={(e) => setNomeUsuario(e.target.value)}
                      className="auth-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="client-phone" style={styles.label}>
                      Telefone / WhatsApp
                    </label>
                    <input
                      id="client-phone"
                      required
                      type="text"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      className="auth-input"
                    />
                  </div>
                </div>

                <div style={styles.fieldGroup}>
                  <label htmlFor="client-email" style={styles.label}>
                    E-mail
                  </label>
                  <input
                    id="client-email"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="auth-input"
                  />
                </div>

                <div style={{ marginTop: "20px" }}>
                  <button type="submit" className="btn-burgundy">
                    Salvar Alterações
                  </button>
                </div>
                {perfilSalvo && (
                  <p
                    role="status"
                    style={{ color: "var(--text-muted)", marginTop: "12px" }}
                  >
                    {integrado ? "Dados salvos no servidor." : "Alterações salvas nesta sessão."}
                  </p>
                )}
              </form>

              {/* Card de Dependentes */}
              <div className="client-card" style={styles.card}>
                <h2 style={styles.cardHeading}>Gerenciar Dependentes</h2>
                {avisoDependente && <p className="agenda-notice" role="status">{avisoDependente}</p>}
                <p style={styles.subtext}>
                  Cadastre dependentes para poder agendar horários em nome deles
                  na mesma conta.
                </p>

                {/* Lista de dependentes cadastrados */}
                <div style={styles.dependentList}>
                  {dependentes.length === 0 ? (
                    <p style={styles.emptyText}>
                      Nenhum dependente cadastrado.
                    </p>
                  ) : (
                    dependentes.map((dep) => (
                      <div
                        key={dep.id}
                        className="client-dependent-row"
                        style={styles.dependentRow}
                      >
                        <div>
                          <strong style={styles.depName}>{dep.nome}</strong>
                          <span style={styles.depParentesco}>
                            {" "}
                            • {dep.parentesco}
                          </span>
                          <p style={styles.subtext}>{dep.dataNascimento ? `Nascimento: ${formatarData(dep.dataNascimento)}` : 'Nascimento não informado no cadastro antigo.'}</p>
                        </div>
                        {!integrado && <button
                          onClick={() => removerDependente(dep.id)}
                          style={styles.removeDepBtn}
                        >
                          Remover
                        </button>}
                      </div>
                    ))
                  )}
                </div>

                {/* Formulário para adicionar novo dependente */}
                <form onSubmit={adicionarDependente} style={styles.addDepForm}>
                  <h3 style={styles.smallHeading}>Adicionar novo dependente</h3>
                  <div style={{ marginBottom: '12px' }}><label htmlFor="client-dependent-birth" style={styles.label}>Data de nascimento *</label><input id="client-dependent-birth" className="auth-input" type="date" required max={dataLocal()} value={novoNascimentoDep} onChange={e => setNovoNascimentoDep(e.target.value)} /></div>
                  {erroDependente && <p className="agenda-error" role="alert">{erroDependente}</p>}
                  <div className="form-row-2" style={{ marginBottom: "12px" }}>
                    <div>
                      <label
                        htmlFor="client-dependent-name"
                        style={styles.label}
                      >
                        Nome
                      </label>
                      <input
                        id="client-dependent-name"
                        type="text"
                        required
                        maxLength={45}
                        placeholder="Nome do dependente"
                        value={novoNomeDep}
                        onChange={(e) => setNovoNomeDep(limparNome(e.target.value))}
                        className="auth-input"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="client-dependent-relation"
                        style={styles.label}
                      >
                        Parentesco
                      </label>
                      <select
                        id="client-dependent-relation"
                        value={novoParentesco}
                        onChange={(e) => setNovoParentesco(e.target.value)}
                        className="auth-input"
                      >
                        <option value="Filho(a)">Filho(a)</option>
                        <option value="Cônjuge">Cônjuge</option>
                        <option value="Outro">Outro</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={salvandoDependente}
                    className="btn-gold"
                    style={{ width: "100%" }}
                  >
                    {salvandoDependente ? 'Salvando dependente...' : '+ Adicionar Dependente'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
      {cancelando && <CancelBookingDialog agendamento={cancelando} aoFechar={() => setCancelando(null)} aoConfirmar={async (id, motivo) => { const resultado = await cancelarAgendamento(id, motivo); if (resultado.ok) setAvisoCancelamento("Agendamento cancelado. O horário foi liberado."); return resultado; }} />}
    </div>
  );
}

const styles = {
  dashboardLayout: {
    display: "grid",
    gridTemplateColumns: "240px minmax(0, 1fr)",
    minHeight: "calc(100vh - 80px)",
    backgroundColor: "var(--bg-page)",
  },
  sidebar: {
    backgroundColor: "var(--espresso)",
    color: "#ffffff",
    padding: "24px 16px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    borderRight: "1px solid var(--border-warm)",
  },
  sidebarSection: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  sidebarCategory: {
    fontSize: "0.7rem",
    fontWeight: 700,
    letterSpacing: "0.12em",
    color: "var(--gold)",
    marginBottom: "12px",
    paddingLeft: "12px",
  },
  sidebarItem: {
    background: "none",
    border: "none",
    color: "#f2f3f5",
    textAlign: "left",
    padding: "12px 14px",
    borderRadius: "8px",
    fontSize: "0.92rem",
    fontWeight: 500,
    cursor: "pointer",
    transition: "background 0.2s",
  },
  sidebarItemActive: {
    backgroundColor: "var(--bg-cream)",
    color: "var(--espresso)",
    border: "none",
    textAlign: "left",
    padding: "12px 14px",
    borderRadius: "8px",
    fontSize: "0.92rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  sidebarLogout: {
    backgroundColor: "transparent",
    border: "1px solid rgba(242, 243, 245, 0.3)",
    color: "#f2f3f5",
    padding: "10px",
    borderRadius: "8px",
    fontSize: "0.84rem",
    fontWeight: 600,
    cursor: "pointer",
    textAlign: "center",
    textTransform: "uppercase",
  },
  mainContent: {
    padding: "32px 40px",
    minWidth: 0,
  },
  topHeaderRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "20px",
  },
  kicker: {
    display: "inline-block",
    fontSize: "0.72rem",
    fontWeight: 700,
    letterSpacing: "0.14em",
    color: "var(--burgundy)",
    marginBottom: "4px",
  },
  pageTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "2rem",
    color: "var(--espresso)",
  },
  pageSubtitle: {
    fontSize: "0.9rem",
    color: "var(--text-muted)",
    marginTop: "4px",
  },
  card: {
    backgroundColor: "#ffffff",
    border: "1px solid var(--border-warm)",
    borderRadius: "14px",
    padding: "22px",
  },
  cardHeading: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: "0.95rem",
    color: "var(--espresso)",
    marginBottom: "18px",
  },
  emptyBox: {
    textAlign: "center",
    padding: "30px 0",
  },
  emptyText: {
    color: "var(--text-muted)",
    marginBottom: "12px",
    fontSize: "0.9rem",
  },
  linkBtn: {
    background: "none",
    border: "none",
    color: "var(--burgundy)",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: "0.9rem",
    textDecoration: "underline",
  },
  listContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  bookingItem: {
    backgroundColor: "var(--bg-page)",
    border: "1px solid var(--border-warm)",
    borderRadius: "12px",
    padding: "16px 20px",
    display: "grid",
    gridTemplateColumns: "64px minmax(0, 1fr) auto auto",
    alignItems: "center",
    gap: "20px",
  },
  bookingInfo: {
    display: "flex",
    flexDirection: "column",
    gap: "3px",
  },
  serviceTitle: {
    fontSize: "1.02rem",
    fontWeight: 700,
    color: "var(--espresso)",
  },
  bookingDetails: {
    fontSize: "0.84rem",
    color: "var(--text-muted)",
  },
  bookingActions: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  statusConfirmed: {
    backgroundColor: "var(--burgundy)",
    color: "#ffffff",
    fontSize: "0.74rem",
    fontWeight: 700,
    padding: "4px 12px",
    borderRadius: "999px",
  },
  statusWaiting: {
    backgroundColor: "var(--gold)",
    color: "var(--espresso)",
    fontSize: "0.74rem",
    fontWeight: 700,
    padding: "4px 12px",
    borderRadius: "999px",
  },
  cancelBtn: {
    background: "none",
    border: "none",
    color: "var(--burgundy)",
    fontSize: "0.8rem",
    fontWeight: 700,
    cursor: "pointer",
    textDecoration: "underline",
  },
  profileGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, 1fr)",
    gap: "20px",
    marginTop: "22px",
    alignItems: "start",
  },
  avatarEditRow: {
    display: "flex",
    alignItems: "center",
    gap: "20px",
    marginBottom: "20px",
    paddingBottom: "20px",
    borderBottom: "1px solid var(--border-warm)",
  },
  bigAvatar: {
    width: "72px",
    height: "72px",
    borderRadius: "50%",
    objectFit: "cover",
    border: "2px solid var(--gold)",
  },
  label: {
    display: "block",
    fontSize: "0.82rem",
    fontWeight: 600,
    color: "var(--espresso)",
    marginBottom: "6px",
  },
  hintText: {
    display: "block",
    fontSize: "0.75rem",
    color: "var(--text-muted)",
    marginTop: "4px",
  },
  fieldGroup: {
    marginBottom: "16px",
  },
  subtext: {
    fontSize: "0.86rem",
    color: "var(--text-muted)",
    marginBottom: "18px",
  },
  dependentList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginBottom: "22px",
  },
  dependentRow: {
    backgroundColor: "var(--bg-cream)",
    border: "1px solid var(--border-warm)",
    padding: "10px 14px",
    borderRadius: "8px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  depName: {
    fontSize: "0.9rem",
    color: "var(--espresso)",
  },
  depParentesco: {
    fontSize: "0.8rem",
    color: "var(--text-muted)",
  },
  removeDepBtn: {
    background: "none",
    border: "none",
    color: "var(--burgundy)",
    fontSize: "0.78rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  addDepForm: {
    backgroundColor: "var(--bg-page)",
    border: "1px solid var(--border-warm)",
    padding: "16px",
    borderRadius: "10px",
  },
  smallHeading: {
    fontSize: "0.95rem",
    fontWeight: 700,
    color: "var(--espresso)",
    marginBottom: "12px",
  },
};
