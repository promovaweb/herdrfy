# Configuração

Peça: "use herdrfy para configurar o Herdr". O agente roda o diagnóstico,
mostra as pendências e resolve cada uma com a sua confirmação.

## Integrações do TUI

As integrações contam ao Herdr TUI o estado e a sessão de cada agente:

```bash
herdr integration status
herdr integration install claude
herdr integration install codex
herdr integration install antigravity-cli
herdr integration install opencode
```

Reinicie os agentes que já estavam abertos para carregar a integração. O
`herdr integration install` não tem alvo `muse`: o Herdr detecta o estado do
Muse pela tela.

## Templates do herdr-core

Um template guarda o comando de um agente e as instruções de abertura. O
Herdrfy traz cinco, com as permissões liberadas: `claude-yolo`, `codex-yolo`,
`agy-yolo`, `opencode-yolo` e `muse-yolo`. Depois de copiados para
`~/.config/herdr-core/templates/`, iniciar um agente fica assim:

```bash
hc run --bg --name revisor claude-yolo "Revise só src/x.ts."
```

## Arquivos de configuração

| Produto | Arquivo | Como conferir |
| --- | --- | --- |
| Herdr TUI | `~/.config/herdr/config.toml` | `herdr config check` |
| herdr-core | `~/.config/herdr-core/config.toml` | opcional; vale no próximo terminal |
| Herdr Desktop | `~/.config/herdr-app/` | `herdr-app status` |

Para mudar tema, atalhos ou barra lateral do TUI, diga o que quer. O agente
faz backup do arquivo, altera só a chave indicada, valida e recarrega com
`herdr server reload-config`.

## Instruções do projeto

Agentes novos não conhecem a skill. Para que todo agente aberto no projeto
siga as mesmas instruções, diga: "grave as instruções do Herdr no AGENTS.md".

```bash
cd /caminho/do/projeto
node ~/.agents/skills/herdrfy/scripts/instructions.mjs --check
node ~/.agents/skills/herdrfy/scripts/instructions.mjs
```

O bloco entra no `AGENTS.md` e no `CLAUDE.md`, entre dois marcadores:

```markdown
<!-- herdrfy:start -->
...
<!-- herdrfy:end -->
```

Rodar de novo atualiza só o que está entre eles e preserva o que você
escreveu fora dos marcadores. Para valer em todos os projetos, use `--global`
(atualiza `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`,
`~/.config/opencode/AGENTS.md` e `~/.gemini/GEMINI.md`, nas pastas que
existirem; não cria arquivo separado para o Muse, que lê `AGENTS.md` do
projeto e inclui as regras pessoais do Claude Code). Para tirar, use `--remove`.

Rode o comando de novo depois de atualizar a skill: `--check` responde
`outdated` nos arquivos que ficaram com o bloco antigo. Blocos gravados antes
da versão 0.2.0 usavam os marcadores `herdrfy:inicio` e `herdrfy:fim`; o
script reconhece e regrava com os atuais.

Se o seu `AGENTS.md` já tem instruções de Herdr escritas à mão que dizem o
contrário do bloco, o agente aponta as linhas e pergunta qual fica.

O bloco cuida das regras. Para que as skills, os servidores MCP e os hooks
do projeto também cheguem ao Claude Code, ao Codex e ao Antigravity CLI,
guarde cada skill uma vez em `.agents/skills/<nome>/`, crie o link
`.claude/skills/<nome>` para a mesma pasta e espelhe o `.mcp.json` no
`.codex/config.toml` e no plugin do `agy` em `.agents/plugins/<nome>/`. A
tabela completa de pastas por agente está na referência
`instrucoes.md` da skill.

## Códigos de saída dos scripts

Os três scripts aceitam `--help` e `--json` e respondem em inglês, como os binários do Herdr.

| Script | Código 0 | Código 1 | Código 2 |
| --- | --- | --- | --- |
| `where.mjs` | resposta obtida | não conseguiu ler o Herdr | argumento inválido |
| `doctor.mjs` | conferência feita | não se aplica | argumento inválido |
| `instructions.mjs` | bloco gravado ou atual | `--check` achou arquivo sem o bloco atual | argumento inválido |
