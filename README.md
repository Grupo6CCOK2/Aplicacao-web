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

Na administração, Minha agenda diária e Minha agenda geral mostram somente os atendimentos do profissional vinculado à conta do administrador, filtrados pelo ID. A aba Agendamentos continua reunindo o salão inteiro. Sem cadastro de profissional vinculado, as agendas pessoais ficam vazias e informam a situação.

Os dados iniciais incluem Fred como profissional vinculado à própria conta administrativa e aos 12 serviços oficiais. O tipo de conta permanece administrador. A gestão da equipe identifica essa conta como administrativa e não oferece os botões comuns de edição/remoção nela.

A Visão geral administrativa reúne os agendamentos de todas as datas, com busca por cliente ou profissional. Os cards mostram total, concluídos, cancelados e registros em aberto; a consulta diária continua na agenda. Os gráficos demonstrativos são identificados nos próprios painéis.

- [Integração, endpoints e limites do Java atual](docs/INTEGRACAO.md)
- [Organização do React](docs/ARQUITETURA.md)
- [Estado do projeto](docs/ESTADO-DO-PROJETO.md)
- [Orientações para assistentes](AGENTS.md)

Os clientes de demonstração e os agendamentos para a apresentação estão nos INSERTs de `script_DER_V3.sql`, no repositório Banco-de-dados. Execute o script em um banco novo e use a mesma versão atualizada do Java. Financeiro e gráficos continuam demonstrativos.
