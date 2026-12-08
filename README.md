# HexaDevs — Fred Cabeleireiros

Front-end em React/Vite integrado à API Java e ao MySQL. A integração atual inclui dependentes com nascimento, destaques persistidos e ações de confirmar/concluir atendimentos. Consulte a documentação para as limitações ainda existentes.

## Executar

Na pasta do projeto:

```powershell
npm install
npm run dev
```

Abra o endereço mostrado pelo Vite. Para usar login e dados reais, a API Java precisa estar em execução na porta 8080, com MySQL e esquema do banco configurados. O front não instala ou inicia esses serviços.

O Vite encaminha `/api` para `http://localhost:8080`, removendo o prefixo. O proxy utiliza a origem de desenvolvimento aceita pelo Java (`http://localhost:5173`), inclusive quando a prévia é aberta em `127.0.0.1`. A configuração vale para desenvolvimento e `npm run preview`.

O arquivo `.env.example` informa `VITE_API_URL=/api`. Em uma hospedagem real, configure um proxy equivalente ou a URL pública da API e a política de cookies/CORS do servidor. O proxy do Vite não é um servidor de produção.

## Comandos

| Comando | Uso |
| --- | --- |
| `npm run dev` | Desenvolvimento |
| `npm run build` | Gerar `dist` |
| `npm run preview` | Conferir o build local |
| `npm run lint` | Verificação estática |
| `npm test` | Regras de agenda, cadastro e contratos da API |

## Integração e dados

Login/logout usam o cookie HttpOnly do Java. O token retornado no corpo do login não é armazenado. O sessionStorage guarda somente o ID usado para restaurar a interface; a sessão é conferida na API antes de exibir áreas protegidas.

Após o login, serviços, funcionários, vínculos e agendamentos vêm do servidor. Na área administrativa, a lista de clientes também vem da API. A home pública consulta o catálogo no servidor sem exigir login. A apresentação da equipe anônima ainda usa os exemplos locais.

Descrição e destaque dos serviços são salvos no servidor. Fotos, categorias e cargos visuais ainda ficam no navegador. Reservas e alterações suportadas só mostram sucesso após a resposta do servidor.

## Documentação

A área do funcionário possui Agenda diária, com seleção de data, e Agenda geral, com todos os atendimentos do profissional em ordem cronológica. Ambas permitem consultar detalhes e realizar as ações de status disponíveis.

Na administração, Minha agenda reúne os modos Dia e Todas as datas, mostrando somente os atendimentos do profissional vinculado à conta do administrador, filtrados pelo ID. Agenda do salão reúne todos os profissionais no mês escolhido. Sem cadastro de profissional vinculado, a agenda pessoal fica vazia e informa a situação.

Os dados iniciais incluem Fred como profissional vinculado à própria conta administrativa e aos 12 serviços oficiais. O tipo de conta permanece administrador. A gestão da equipe identifica essa conta como administrativa e não oferece os botões comuns de edição/remoção nela.

A Visão geral do mês permite escolher mês e ano, mostra totais de agendamentos, concluídos, cancelados e taxa de ocupação estimada. A tabela e a Agenda do salão acompanham o mês selecionado; a busca por cliente/profissional atua apenas na lista. O gráfico mostra quantidades reais dos doze meses do ano escolhido, com números e seleção por clique.

A ocupação divide minutos reservados (pendentes, confirmados e concluídos, sem cancelados) pela capacidade do mês: terça a sábado, 9h–20h, com almoço de 12h–13h. Considera profissionais ativos e inativos com atendimentos válidos no mês. Conflitos do mesmo profissional não duplicam minutos. É uma estimativa baseada nas durações atuais e no expediente padrão, sem reconstruir jornadas históricas ou feriados.

- [Integração, endpoints e limites do Java atual](docs/INTEGRACAO.md)
- [Organização do React](docs/ARQUITETURA.md)
- [Estado do projeto](docs/ESTADO-DO-PROJETO.md)
- [Orientações para assistentes](AGENTS.md)

Os clientes de demonstração e os agendamentos para a apresentação estão nos INSERTs de `script_DER_V3.sql`, no repositório Banco-de-dados. Execute o script em um banco novo e use a mesma versão atualizada do Java. O painel financeiro continua demonstrativo; os gráficos mensais da visão geral utilizam os agendamentos carregados do servidor.
