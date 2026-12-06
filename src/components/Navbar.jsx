import { useEffect, useRef, useState } from 'react';
import './Navbar.css';
export default function Navbar({ paginaAtual, mudarPagina, usuarioLogado, tipoUsuario, aoSair }) {
  const [menuAberto, setMenuAberto] = useState(false);
  const [secao, setSecao] = useState('inicio');
  const ultimoClique = useRef(0);
  const destinoPerfil = Number(tipoUsuario) === 2 ? 'admin' : Number(tipoUsuario) === 1 ? 'funcionario' : 'cliente';
  const links = [['inicio', 'Início'], ['sobre', 'Sobre'], ['profissionais', 'Profissionais'], ['servicos', 'Serviços'], ['contato', 'Contato']];
  useEffect(() => {
    if (paginaAtual !== 'inicio') return;
    const observar = () => { if (Date.now() - ultimoClique.current < 900) return; const visiveis = ['inicio', 'sobre', 'servicos', 'profissionais', 'contato'].filter(id => document.getElementById(id)?.getBoundingClientRect().top <= 190); if (visiveis.length) setSecao(visiveis.at(-1)); };
    window.addEventListener('scroll', observar, { passive: true });
    return () => window.removeEventListener('scroll', observar);
  }, [paginaAtual]);
  const irPara = (e, pagina, ancora) => {
    e.preventDefault(); setMenuAberto(false); ultimoClique.current = Date.now();
    setSecao(ancora || pagina); mudarPagina(pagina);
    if (ancora) setTimeout(() => document.getElementById(ancora)?.scrollIntoView({ behavior: 'smooth' }), 60);
  };
  const ativo = paginaAtual === 'inicio' ? secao : paginaAtual;
  return <header className="site-navbar" style={styles.header}>
    <div className="container site-navbar-container" style={styles.navContainer}>
      <a href="#inicio" onClick={e => irPara(e, 'inicio')} style={styles.logoWrapper}><span style={styles.logoTitle}>FRED.</span><span style={styles.logoSub}>CABELEIREIROS</span></a>
      <button className="navbar-menu-toggle" type="button" aria-expanded={menuAberto} aria-controls="main-navigation" onClick={() => setMenuAberto(!menuAberto)}>{menuAberto ? 'Fechar menu ×' : 'Menu ☰'}</button>
      <nav id="main-navigation" aria-label="Navegação principal" className={`nav-center-links ${menuAberto ? 'nav-is-open' : ''}`} style={styles.navLinks}>{links.map(([id, titulo]) => <a key={id} href={`#${id}`} aria-current={ativo === id ? 'location' : undefined} onClick={e => irPara(e, 'inicio', id === 'inicio' ? undefined : id)} style={ativo === id ? styles.linkActive : styles.link}>{titulo}</a>)}</nav>
      <div className="navbar-actions" style={styles.actions}>{usuarioLogado ? <div style={styles.userBadge}><button className="nav-profile-button" onClick={() => mudarPagina(destinoPerfil)}>Olá, {usuarioLogado}</button><button onClick={aoSair} style={styles.logoutBtn}>Sair</button></div> : <><a href="#login" onClick={e => irPara(e, 'login')} style={styles.loginLink}>Entrar</a><a href="#cadastro" onClick={e => irPara(e, 'cadastro')} className="nav-register" aria-current={paginaAtual === 'cadastro' ? 'page' : undefined}>Criar conta</a></>}
      <a href="#agendar" onClick={e => irPara(e, 'agendamento')} className="btn-burgundy">Agendar horário</a></div>
    </div>
  </header>;
}
const styles = {
  header: {
    backgroundColor: "var(--bg-cream)",
    borderBottom: "1px solid var(--border-warm)",
    boxShadow: "0 4px 16px rgba(17, 18, 20, 0.06)",
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  navContainer: {
    height: "80px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logoWrapper: {
    display: "flex",
    flexDirection: "column",
    textDecoration: "none",
    color: "var(--espresso)",
    lineHeight: 1,
  },
  logoTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.75rem",
    fontWeight: 700,
  },
  logoSub: {
    fontSize: "0.6rem",
    letterSpacing: "0.24em",
    color: "var(--burgundy)",
    fontWeight: 700,
    marginTop: "3px",
  },
  navLinks: {
    display: "flex",
    alignItems: "center",
    gap: "34px",
  },
  link: {
    textDecoration: "none",
    color: "var(--text-main)",
    fontSize: "0.94rem",
    fontWeight: 500,
  },
  linkActive: {
    textDecoration: "none",
    color: "var(--burgundy)",
    fontSize: "0.94rem",
    fontWeight: 700,
    borderBottom: "2px solid var(--gold)",
    paddingBottom: "4px",
  },
  actions: {
    display: "flex",
    alignItems: "center",
    gap: "22px",
  },
  loginLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    textDecoration: "none",
    color: "var(--espresso)",
    fontWeight: 600,
    fontSize: "0.92rem",
  },
  loginLinkActive: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    textDecoration: "none",
    color: "var(--burgundy)",
    fontWeight: 700,
    fontSize: "0.92rem",
    borderBottom: "2px solid var(--gold)",
    paddingBottom: "3px",
  },
  userBadge: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    backgroundColor: "#ffffff",
    border: "1px solid var(--border-warm)",
    padding: "5px 12px 5px 6px",
    borderRadius: "999px",
  },
  userInfoClickable: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    cursor: "pointer",
  },
  userAvatar: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    objectFit: "cover",
  },
  userName: {
    fontSize: "0.85rem",
    fontWeight: 700,
    color: "var(--espresso)",
    textTransform: "capitalize",
  },
  logoutBtn: {
    background: "none",
    border: "none",
    color: "var(--burgundy)",
    fontSize: "0.78rem",
    fontWeight: 700,
    cursor: "pointer",
    borderLeft: "1px solid var(--border-warm)",
    paddingLeft: "10px",
  },
};
