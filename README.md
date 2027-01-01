<p align="center">
  <a href="https://promovaweb.com/herdrfy/">
    <picture>
      <source type="image/svg+xml" srcset="https://raw.githubusercontent.com/promovaweb/herdrfy/main/brand/logo/icon.svg">
      <img alt="Herdrfy" src="https://raw.githubusercontent.com/promovaweb/herdrfy/main/brand/logo/icon.png" width="112" height="112">
    </picture>
  </a>
</p>

<h1 align="center">Herdrfy</h1>

<p align="center">
  Peça ao seu agente para chamar outros agentes. Ele abre, acompanha e traz o resultado para você.
</p>

<p align="center">Um projeto da <a href="https://promovaweb.com">Promovaweb</a></p>

<p align="center">
  <a href="https://github.com/promovaweb/herdrfy/releases/latest"><img alt="GitHub Release" src="https://img.shields.io/github/v/release/promovaweb/herdrfy"></a>
  <a href="LICENSE"><img alt="Licença" src="https://img.shields.io/github/license/promovaweb/herdrfy"></a>
  <a href="https://github.com/promovaweb/herdrfy/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/promovaweb/herdrfy/actions/workflows/ci.yml/badge.svg"></a>
</p>

<p align="center">
  <a href="https://promovaweb.com/discord"><img alt="Discord: obter ajuda e conversar com a Comunidade" src="https://img.shields.io/badge/Discord-Obter%20ajuda%20e%20conversar%20com%20a%20Comunidade-5865F2?style=for-the-badge&logo=discord&logoColor=white"></a>
</p>

<p align="center">
  <a href="https://promovaweb.com/herdrfy/">Site do Herdrfy</a> ·
  <a href="https://promovaweb.com/docs/herdrfy/">Documentação</a> ·
  <a href="https://promovaweb.com/harness/">Harness</a> ·
  <a href="https://promovaweb.com/ferramentas/">Ferramentas</a> ·
  <a href="https://promovaweb.com/discord">Discord</a> ·
  <a href="https://promovaweb.com/planos?utm_source=github&utm_medium=readme&utm_campaign=herdrfy">Planos da Promovaweb</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

## O que é

Você está no Claude Code e quer que o Codex revise o que acabou de ser feito. Com o Herdrfy, basta pedir na conversa. O seu agente abre o Codex em outro terminal, passa a tarefa, espera terminar, confere o resultado e volta com um resumo.

O Herdrfy é uma skill para quem usa o [Herdr](https://github.com/herdrdev/herdr), o programa que mantém vários terminais e agentes abertos lado a lado. Funciona no terminal e no Herdr Desktop, com Claude Code, Codex, Antigravity CLI, OpenCode e Muse Code.

## Instalação

Você precisa do Herdr, de [herdr.dev](https://herdr.dev), e do Node.js 18 ou mais novo. Depois, rode:

```bash
npx skills add promovaweb/herdrfy --skill herdrfy -g
```

O instalador pergunta em quais agentes você quer a skill. Para atualizar, rode o mesmo comando.

## Primeiros passos

1. Abra o Herdr e inicie o seu agente dentro dele.
2. Peça para preparar o projeto:

   > Use o herdrfy para configurar este projeto.

3. Faça o primeiro pedido:

   > Abre um Codex e pede para ele revisar o que mudei hoje. Não deixa ele editar nada.

O outro agente aparece no seu Herdr e você acompanha o trabalho dele enquanto continua a conversa.

<!-- apoio:inicio -->
<!-- markdownlint-capture -->
<!-- markdownlint-disable MD013 MD033 -->

## Apoio

Este projeto é aberto e gratuito. Obrigado às empresas que apoiam o trabalho da Promovaweb e ajudam a manter este repositório.

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <a href="https://cart.staycloud.com/aff?aff=343&amp;to=vps-cloud&amp;utm_source=afiliado&amp;utm_campaign=promovaweb&amp;utm_medium=readme&amp;utm_content=herdrfy" rel="sponsored noopener"><img src="https://media.promovaweb.com/apoiadores/staycloud.png" alt="StayCloud: feche o notebook, seus agentes continuam no servidor. VPS em São Paulo, com acesso root e NVMe."></a><br><br>
      <a href="https://cart.staycloud.com/aff?aff=343&amp;to=vps-cloud&amp;utm_source=afiliado&amp;utm_campaign=promovaweb&amp;utm_medium=readme&amp;utm_content=herdrfy" rel="sponsored noopener"><strong>StayCloud</strong></a><br>
      VPS no Brasil para aplicações e agentes de código.<br>
      <sub>Link de afiliado: a Promovaweb recebe comissão pelas contratações.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <a href="https://orkesio.com/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=promovaweb&amp;utm_content=herdrfy"><img src="https://media.promovaweb.com/apoiadores/orkesio.png" alt="Orkesio: uma chamada de API, mensagem entregue no WhatsApp. API de WhatsApp com suporte humano."></a><br><br>
      <a href="https://orkesio.com/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=promovaweb&amp;utm_content=herdrfy"><strong>Orkesio</strong></a><br>
      API para integrar o seu sistema ao WhatsApp.
    </td>
  </tr>
</table>

<!-- markdownlint-restore -->
<!-- apoio:fim -->

## O que pedir

| Você quer | Diga ao agente |
| --- | --- |
| Uma segunda opinião | "Pede para o Codex revisar esta mudança e me diz o que ele achou." |
| Dividir um trabalho grande | "Abre um agente para cada pasta de `packages/` e me traz um resumo de cada um." |
| Deixar algo demorado rodando | "Roda os testes em outro terminal e me avisa quando terminar." |
| Saber como está | "Como está o agente que revisa o login?" |
| Mudar o rumo | "Diz para ele olhar só a tela de cadastro." |
| Arrumar a casa | "Fecha os agentes que você abriu." |

Quanto mais claro o pedido, melhor o resultado. Diga o que o outro agente deve fazer, em quais arquivos e se ele pode editar.

### Um agente por vez ou vários juntos

Antes de abrir o primeiro agente, ele pergunta como você prefere trabalhar:

- **Um por vez:** cada resultado é conferido antes de o próximo começar.
- **Em paralelo:** vários trabalham ao mesmo tempo. Termina antes e usa mais memória e mais do seu plano.

A resposta fica guardada. Para trocar, é só dizer: "a partir de agora, um agente por vez". Você também pode escolher se os agentes abrem ao lado ou em uma aba nova.

## Antes de usar

Os agentes abertos pelo Herdrfy **editam arquivos e rodam comandos sem pedir confirmação**. Use em pastas onde isso é aceitável e com o trabalho salvo no Git. Se um deles parar com uma pergunta, ela chega até você.

O seu agente só encerra o que ele mesmo abriu. Os seus outros terminais continuam como estavam.

## Se algo não funcionar

Peça ao próprio agente:

> Use o herdrfy para verificar a minha instalação e me diga o que falta.

Os casos mais frequentes estão em [problemas comuns](docs/user/07-problemas-comuns.md).

## Documentação

- [Guia de uso no site](https://promovaweb.com/docs/herdrfy/), também [em Markdown](docs/user/README.md).
- [Como cada agente é iniciado](docs/user/04-agentes.md), com o comando completo.
- [Configuração, preferências e scripts](docs/user/06-configuracao.md).

## Feito com

| Projeto | Para quê |
| --- | --- |
| [Herdr](https://github.com/herdrdev/herdr) | multiplexador de terminal para agentes de código, no Herdr TUI |
| [herdr-core](https://github.com/herdrdev/herdr-core) | terminais dos agentes no Desktop |
| [Herdr Desktop](https://github.com/herdrdev/herdr-app) | janela do Desktop |
| [Node.js](https://github.com/nodejs/node) | execução dos scripts da skill |
| [Skills CLI](https://github.com/vercel-labs/skills) | instalação da skill com `npx skills` |

Herdr, herdr-core e Herdr Desktop são projetos de [herdrdev](https://github.com/herdrdev). Este repositório não é afiliado a eles.

## Comunidade e suporte

- **Discord:** [obter ajuda e conversar com a Comunidade](https://promovaweb.com/discord).
- **Bugs e pedidos:** abra uma [issue](https://github.com/promovaweb/herdrfy/issues) com a versão, o sistema operacional e o passo a passo para reproduzir.
- **Novidades:** acompanhe o [CHANGELOG](CHANGELOG.md) e as [releases](https://github.com/promovaweb/herdrfy/releases).

<!-- colaboracao:inicio -->
## Colabore

Não recebemos pull requests neste repositório. Se você encontrou um erro, teve uma ideia ou quer propor uma melhoria, copie a frase abaixo e cole no seu agente de IA para abrir uma issue:

```text
Leia https://raw.githubusercontent.com/promovaweb/herdrfy/main/CONTRIBUTING.md e abra para mim uma issue no repositório promovaweb/herdrfy. O que eu quero contar: <escreva aqui o erro, a ideia ou a melhoria, do seu jeito>
```

Prefere escrever direto pelo navegador? [Abra uma issue no GitHub](https://github.com/promovaweb/herdrfy/issues/new/choose).
<!-- colaboracao:fim -->

## Contribuir

O repositório aceita colaborações por issue (texto, referências e scripts). Leia o [`CONTRIBUTING.md`](CONTRIBUTING.md) antes de abrir uma issue.

## Promovaweb

O Herdrfy é mantido pela [Promovaweb](https://promovaweb.com), comunidade de co-working digital onde profissionais aprendem a construir, automatizar e gerir negócios de tecnologia e IA com aulas ao vivo, Co-works e revisão de projetos reais.

Quer usar o Herdrfy em projetos de verdade, com acompanhamento? Conheça os [planos da Promovaweb](https://promovaweb.com/planos?utm_source=github&utm_medium=readme&utm_campaign=herdrfy).

## Licença

Distribuído sob a [GNU AGPL 3.0](LICENSE). A licença não concede o uso do
nome e do logo do Herdrfy nem da marca Promovaweb (AGPL 3.0, seção 7, item e).
