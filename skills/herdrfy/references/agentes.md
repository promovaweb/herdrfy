# Agentes com as permissões liberadas

Todo agente que esta skill inicia sai pelo comando completo, com as flags que
dispensam os pedidos de aprovação. Sem alias de shell, sem `zsh -ic`, sem
comando encurtado. O comando escrito por extenso funciona em qualquer
máquina e fica registrado no `argv` do terminal, onde dá para conferir.

## Tabela de comandos

| Agente | Comando completo | Primeira tarefa no lançamento |
| --- | --- | --- |
| Claude Code | `claude --permission-mode=auto --dangerously-skip-permissions` | último argumento: `claude ... "tarefa"` |
| Codex | `codex --yolo --no-daemon` | último argumento: `codex ... "tarefa"` |
| Antigravity CLI | `agy --dangerously-skip-permissions --no-server` | opção interativa: `agy --dangerously-skip-permissions --no-server -i "tarefa"` |
| OpenCode | `opencode --standalone --auto` | opção própria: `opencode --standalone --auto --prompt "tarefa"` |
| Muse Code | `muse --yolo` | último argumento: `muse --yolo "tarefa"` |

Use `--no-daemon` também no TUI. Assim os comandos do Codex continuam na
árvore de processos do terminal que o iniciou, e o Herdrfy consegue conferir
o PID do shell. Com o daemon compartilhado, várias janelas podem executar
comandos pelo mesmo processo. No Codex 0.180.0, `--yolo` segue aceito, mas
saiu do `--help`; o nome longo de reserva é
`--dangerously-bypass-approvals-and-sandbox`. Na mesma versão, `-c`/`--config`
consta como obsoleto, enquanto `--no-daemon` continua no `--help`.

No Antigravity CLI (`agy` 1.6.5), a sessão já roda isolada por padrão, mas a
pessoa pode ligar `Shared Server` em `/config` (`off`, `attach`,
`auto-start`). `--no-server` força a sessão isolada nesse caso, mantendo o
processo ligado ao terminal. Passe a primeira tarefa com `-i`
(`--prompt-interactive`) para manter a sessão interativa. Não use `-p` nem
`--print`, que rodam uma resposta única e encerram o processo. Outras opções
conferidas em `agy --help`: `--model`, `--effort`, `--mode` (`accept-edits`,
`auto`, `plan`), `--add-dir` e `-c`/`--continue`; subcomandos `agy models`,
`agy mcp` e `agy agents`. Inicie o `agy` na raiz do repositório para carregar
o `AGENTS.md` do projeto e `.agents/skills/`. Ele lê as regras globais em
`~/.gemini/GEMINI.md`, as skills globais em `~/.gemini/config/skills` ou
registradas em `~/.gemini/config/skills.json`, e os MCPs em
`~/.gemini/config/mcp_config.json`. Cada arquivo de regras do `agy` é cortado
em 24.000 bytes; quando ele listar uma skill só pelo nome por limite de
contexto, leia `.agents/skills/<nome>/SKILL.md` ou
`~/.agents/skills/<nome>/SKILL.md`.

No OpenCode 2.4.1, o modo padrão conecta a um serviço em segundo plano
(`opencode serve --service`), fora da árvore do terminal. `--standalone`
sobe um servidor próprio dentro da sessão, mantendo os comandos na árvore do
terminal e permitindo ao localizador conferir a flag `--auto` no processo
cliente.

No Muse Code (`muse` 1.5.5), `--yolo` desliga aprovação e sandbox e confia
no workspace nesta execução. Passe a tarefa inicial como último argumento:
`muse --yolo "<tarefa>"`. Não use `muse exec`, que roda em execução única.
Outras opções conferidas em `muse --help`: `--model` e `--reasoning-effort`.
Login com `muse login`; instalação oficial com
`curl -fsSL https://dev.meta.ai/install.sh | bash`. O binário `muse` é um
launcher que troca de processo: o nome do processo aparece como
`muse-bin-1.5.5-` (cortado em 15 caracteres) e `argv[0]` como
`~/.local/bin/muse-bin-<versão>`. O Muse lê `AGENTS.md` do projeto, inclui
as regras pessoais do Claude Code e avisa que arquivos de regras acima de
65.536 bytes são cortados no contexto inicial de subagentes. Ele lê skills
globais em `~/.agents/skills` e de projeto em `.agents/skills` e
`.claude/skills`.

Na 1.5.5 foram conferidos no Desktop a abertura, uma tarefa com comando no
shell, o estado no Herdr, a leitura das skills e o localizador, que devolve
`agent.name: "muse"` com `permissions: true`.

O Muse também carrega os MCPs do `.mcp.json` do projeto. Com servidores ou
ferramentas demais, ele para antes de chamar o modelo e mostra só "A
configuration problem stopped this turn" (visto com 22 servidores na 1.5.5;
com um servidor não aconteceu). Conta sem cobrança ativa responde com erro
402. Os dois deixam o estado em `error`. Leia a tela, não reenvie a tarefa e
leve o caso à pessoa. A mensagem completa aparece num diagnóstico com
`muse exec --yolo "Responda só: ok"`, único uso de `muse exec` aqui.

Num projeto com MCPs demais, no Linux com o `bwrap` (pacote `bubblewrap`), abra
o Muse com um `.mcp.json` vazio visível só para aquela sessão. O arquivo do
projeto não muda e os outros agentes seguem com os MCPs deles:

```bash
echo '{"mcpServers":{}}' > ~/.cache/mcp-vazio.json
bwrap --dev-bind / / --bind ~/.cache/mcp-vazio.json "$PWD/.mcp.json" \
  muse --yolo "<tarefa>"
```

O Muse aberto assim fica sem os MCPs do projeto: diga isso à pessoa e não
passe a ele tarefa que dependa deles.

### Outros agentes

Para um agente fora da tabela, leia o `--help` dele antes de iniciar e use a
flag que libera as permissões. Flags conferidas nas versões atuais:

| Agente | Flag |
| --- | --- |
| Gemini CLI | `gemini --yolo` |
| GitHub Copilot CLI | `copilot --allow-all` |
| Kimi Code | `kimi --auto` |
| Hermes | `hermes --yolo` |

O Herdr Desktop 0.1.16 também reconhece Goose, oh-my-pi (`omp`) e o agente
do Cursor, com ícone e nome próprios. As flags deles não foram conferidas
aqui: leia o `--help` antes do primeiro lançamento.

Se o `--help` não mostrar uma flag desse tipo, diga isso à pessoa e pergunte
como ela quer iniciar aquele agente. Não invente flag.

## Lançamento por superfície

### Desktop (`hc`)

```bash
hc run --bg --name <nome> --cwd <pasta> \
  --label herdr.space=<seu-espaço> --label herdr.tab=<sua-aba> \
  claude --permission-mode=auto --dangerously-skip-permissions "<tarefa>"

hc run --bg --name <nome> --cwd <pasta> \
  --label herdr.space=<seu-espaço> --label herdr.tab=<sua-aba> \
  codex --yolo --no-daemon "<tarefa>"

hc run --bg --name <nome> --cwd <pasta> \
  --label herdr.space=<seu-espaço> --label herdr.tab=<sua-aba> \
  agy --dangerously-skip-permissions --no-server -i "<tarefa>"

hc run --bg --name <nome> --cwd <pasta> \
  --label herdr.space=<seu-espaço> --label herdr.tab=<sua-aba> \
  opencode --standalone --auto --prompt "<tarefa>"

hc run --bg --name <nome> --cwd <pasta> \
  --label herdr.space=<seu-espaço> --label herdr.tab=<sua-aba> \
  muse --yolo "<tarefa>"
```

- `--bg` sempre. Sem ele, a tela inteira do agente entra na sua saída.
- Programa e argumentos vão separados, um por argumento. Uma única string
  entre aspas vira linha de shell; evite para agentes.
- Os dois `--label` põem o painel na sua aba. Sem eles o agente roda fora da
  janela e aparece só na lista de agentes, sob o seu terminal. Use essa forma
  para auxiliares que a pessoa não pediu para ver, e quando o localizador
  responder `placement` diferente de `tab`
  (ver [desktop.md](desktop.md#terminal-sem-rótulos-de-aba)).
- Tire a tarefa do comando quando ela for longa ou tiver muitas aspas: inicie
  sem tarefa, espere o agente ficar pronto e envie com `hc send`. A tarefa
  passada no comando fica no `argv` e volta inteira na saída de `hc run`,
  `hc get` e `hc kill`.
- Sem `herdr-app` na máquina, a janela escolhe a posição e o tamanho do
  painel. Um painel estreito quebra a tela do agente em linhas curtas e
  atrapalha a leitura: peça o resultado em arquivo. Se a pessoa pediu uma
  direção ("ao lado", "embaixo"), diga no relato que a posição ficou por
  conta da janela.

Com templates instalados (ver [configuracao.md](configuracao.md)), o mesmo
lançamento fica:

```bash
hc run --bg --name <nome> --cwd <pasta> \
  --label herdr.space=<seu-espaço> --label herdr.tab=<sua-aba> \
  claude-yolo "<tarefa>"
```

O template guarda o comando com as flags e as instruções de abertura, e o
core entrega a tarefa depois que o agente informa que está pronto. Confira
`first_message.sent` na resposta: `false` significa que a tarefa não foi
entregue.

Quando o `herdr-app` existe na máquina e a pessoa pediu aba ou espaço novo,
o comando vai em JSON:

```bash
herdr-app do tab.new --name "revisão" --focus false \
  --argv '["claude","--permission-mode=auto","--dangerously-skip-permissions"]' \
  --task "<tarefa>"
```

### TUI (`herdr`)

```bash
herdr agent start <nome> --kind claude --pane <painel> -- \
  --permission-mode=auto --dangerously-skip-permissions
herdr agent start <nome> --kind codex --pane <painel> -- --yolo --no-daemon
herdr agent start <nome> --kind agy --pane <painel> -- --dangerously-skip-permissions --no-server
herdr agent start <nome> --kind opencode --pane <painel> -- --standalone --auto
herdr agent start <nome> --kind muse --pane <painel> -- --yolo
```

- `--kind` escolhe o executável; as flags vão depois de `--`.
- O painel precisa estar no prompt do shell, sem programa em primeiro plano.
- O nome segue o padrão `[a-z][a-z0-9_-]{0,31}` e é único entre os agentes
  vivos.
- A tarefa vai depois, com `herdr agent prompt <nome> "<tarefa>" --wait`.
- `agent start` não cria painel. Divida antes com `herdr pane split`.

## Diálogo de confiança da pasta

Numa pasta que o agente nunca abriu, Claude Code, Codex e Antigravity CLI
(`agy`) podem parar numa pergunta de confiança antes de qualquer tarefa, mesmo
com as flags de permissão. Numa pasta já aceita antes, eles sobem direto. O
herdr-core não recebe status nesse momento: `hc get <t>` mostra `status`
vazio e `hc wait <t>` volta por tempo esgotado.

| Agente | Tela | Aceitar |
| --- | --- | --- |
| Claude Code | "Is this a project you created or one you trust?", com "No, exit" marcado | `down` e `enter` |
| Codex | "Trust this folder?", com "Trust and continue" marcado | `enter` |
| Antigravity CLI | pergunta de confiança da pasta na primeira abertura | leia a tela e envie `enter` na opção de confiar (ou `down` e `enter` conforme a linha marcada) |
| OpenCode | não mostra esse diálogo | nada a responder |

```bash
hc read <t>                       # confirme qual diálogo está na tela
hc keys <t> down enter            # Claude Code
hc keys <t> enter                 # Codex
```

No TUI, as mesmas teclas vão por `herdr agent send-keys <nome> down enter`.

Aceite sem perguntar quando a pasta for a do pedido: o projeto atual, ou a
pasta que a pessoa indicou. Para qualquer outra pasta, mostre o diálogo à
pessoa e espere a resposta. Leia a tela antes de mandar as teclas: as opções
mudam entre versões, e a tecla certa depende de qual linha está marcada.

Depois de aceitar, espere e leia de novo. A tarefa passada no lançamento
costuma rodar sozinha em seguida. A regra de reenvio está em
[orquestracao.md](orquestracao.md#confirmar-que-a-tarefa-começou).

## Conferir que o agente subiu com as flags

```bash
hc get <t> --json                          # Desktop: argv e foreground.argv
herdr pane process-info --pane <painel>    # TUI: campo cmdline
```

`argv` é o comando do lançamento e `foreground.argv` é o programa que está
em primeiro plano agora. Os dois precisam mostrar o agente com as flags. Um
`argv` que começa por `zsh` ou `sh` indica lançamento por shell ou alias,
fora da regra desta skill; a exceção é o lançamento por template, que roda
o `command` do template pelo `sh`.

A tela ajuda como segunda conferência, em painel largo: o Claude Code mostra
"bypass permissions on", o Codex mostra "permissions: YOLO mode" e o
OpenCode mostra "auto" ao lado do modo. No Antigravity CLI, o `hc get` mostra
`status.app: "antigravity"` e o `argv` traz
`agy --dangerously-skip-permissions --no-server`. No Muse Code, o `hc get`
mostra `status.app: "muse"` e o processo real aparece como
`muse-bin-<versão>` com `--yolo`.
Em painel estreito esses textos podem ficar cortados; vale o `argv`.

## O que as flags mudam

Com as permissões liberadas, o agente edita arquivos e roda comandos sem
pedir aprovação. Por isso cada tarefa precisa de escopo escrito: quais
arquivos ou pastas, se pode editar, se pode abrir outros agentes e como
avisar o fim. Perguntas que o agente ainda fizer (escolhas de produto,
dúvidas de escopo) continuam indo para a pessoa.
