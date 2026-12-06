import { dataLocal } from './agenda.js';
export const emailValido = valor => /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(String(valor).trim());
export const nomeValido = valor => /^(?=(?:.*\p{L}){2})[\p{L}]+(?:[ '\u2019-][\p{L}]+)*$/u.test(String(valor).trim());
export const limparNome = valor => valor.replace(/[^\p{L} '\u2019-]/gu, '');
export const limparTelefone = valor => valor.replace(/\D/g, '').slice(0, 11);
export function validarDependente(dados, agora = new Date()) {
  if (!nomeValido(dados.nome) || dados.nome.trim().length > 45) return 'Informe um nome válido para o dependente, com 2 a 45 caracteres e sem números.';
  if (!dados.parentesco?.trim() || dados.parentesco.length > 45) return 'Informe o parentesco do dependente.';
  const nascimento = new Date(`${dados.dataNascimento}T12:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dados.dataNascimento || '') || !Number.isFinite(nascimento.getTime()) || dataLocal(nascimento) !== dados.dataNascimento || dados.dataNascimento > dataLocal(agora)) return 'Informe uma data de nascimento válida, que não esteja no futuro.';
  return '';
}
export function validarCadastro(dados, agora = new Date()) {
  if (!nomeValido(dados.nome) || !nomeValido(dados.sobrenome)) return 'Nome e sobrenome precisam ter pelo menos duas letras, sem números.';
  if (dados.nome.trim().length > 45 || dados.sobrenome.trim().length > 45) return 'Nome e sobrenome devem ter no máximo 45 caracteres.';
  if (!/^\d{11}$/.test(dados.telefone)) return 'Informe um WhatsApp com DDD e 11 números.';
  if (!emailValido(dados.email) || dados.email.trim().length > 45) return 'Informe um e-mail válido, como nome@exemplo.com, com até 45 caracteres.';
  const nascimento = new Date(`${dados.nascimento}T12:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dados.nascimento) || !Number.isFinite(nascimento.getTime()) || dataLocal(nascimento) !== dados.nascimento || dados.nascimento >= dataLocal(agora)) return 'Informe uma data de nascimento válida, anterior a hoje.';
  if (dados.senha.length < 6 || !/[A-Za-z]/.test(dados.senha) || !/\d/.test(dados.senha)) return 'A senha precisa ter pelo menos 6 caracteres, incluindo letra e número.';
  if (dados.senha !== dados.confirmarSenha) return 'As senhas não coincidem.';
  return '';
}

