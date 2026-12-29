# Superfícies

O Herdr tem dois produtos, cada um com o seu comando. O Herdrfy chama cada
produto de superfície.

| | Herdr TUI | Herdr Desktop |
| --- | --- | --- |
| Onde roda | dentro de um terminal | numa janela própria |
| Organização | workspaces, abas e painéis | espaços, abas e painéis |
| Comando | `herdr` | `hc` (terminais e agentes) e `herdr-app` (janela) |
| Responsável pelos terminais | o servidor do `herdr` | o herdr-core |

## Informe a sua

O agente detecta a superfície pela árvore de processos do terminal e, quando
ela não basta, pelo ambiente. Você pode dizer na instrução "estou no TUI" ou
"estou no Desktop": a sua frase vale mais que a detecção. Quando a detecção
falha ou contraria a sua instrução, ele pergunta uma vez e guarda a resposta pelo
resto da sessão.

## Por que informar

Um terminal pode carregar sinais das duas superfícies ao mesmo tempo. Isso
acontece, por exemplo, quando o herdr-core foi iniciado de dentro de um
painel do Herdr TUI: os terminais novos herdam `HERDR_ENV=1` e os endereços
antigos (`HERDR_WORKSPACE_ID`, `HERDR_TAB_ID`, `HERDR_PANE_ID`). Com o
servidor do TUI rodando na mesma máquina, um comando `herdr` disparado dali
funciona e cria a aba no TUI, embora você esteja olhando a janela do
Desktop. Foi assim que uma aba solicitada no Desktop acabou aberta no TUI.

Por isso o agente decide a superfície pela árvore de processos, não pelas
variáveis. Ele sobe do próprio processo até o ancestral mais próximo:
processo `herdr-core` é Desktop, processo `herdr` é TUI. As variáveis só
decidem quando a árvore não tem nenhuma das duas, como no macOS, que não
tem a tabela de processos do Linux. Nesse caso, `TERM_PROGRAM=herdr`, que o
TUI grava em cada painel desde a versão 0.9.2, vem antes das outras. A
resposta do localizador mostra os dois lados no objeto `detection` e avisa
com `Warning:` quando as variáveis da outra superfície estão herdadas.

A partir do herdr-core 0.1.23, um core parado sempre inicia com o ambiente de
login, e os terminais deixaram de herdar o ambiente de quem iniciou o core.
A herança acontece em core anterior à 0.1.23 ou ainda não reiniciado desde a
atualização, quando subiu de dentro de um painel do TUI. Para limpar nesses
casos, rode num terminal fora do Herdr:

```bash
hc server restart --fresh
```

Os programas abertos continuam rodando; os terminais novos já nascem sem
as variáveis do TUI. O localizador lembra esse comando numa linha `Fix:`.

A sua informação continua valendo mais que qualquer detecção. Quando ela
contraria a árvore de processos, o localizador mantém a superfície que você
disse, marca `mismatch: true` e avisa que os comandos dela não chegam onde o
agente roda. Se isso acontecer, diga onde você está de fato.

## Terminal aberto fora da janela

Um terminal do herdr-core pode ser criado fora da janela do Desktop: pelo
aplicativo móvel, por `hc run` num servidor ou como auxiliar de outro
agente. Esse terminal não pertence a uma aba da janela, mesmo quando aparece
com um nome de espaço e aba.

Nesse caso não existe "a mesma aba" para o Herdrfy repetir. O que o agente
abrir fica como auxiliar, acessível pelo endereço, com um aviso do agente
para você. Para ver o auxiliar numa aba, mande abrir uma aba nova.

## Janela em outro computador

É comum a janela do Herdr Desktop rodar no seu notebook e os terminais
rodarem num servidor. Nesse arranjo, o `herdr-app` não existe no servidor.
O Herdrfy continua funcionando: ele abre painéis, abas e espaços pelos
rótulos do `hc`, que a janela mostra do mesmo jeito. Só o nome da aba e a
posição exata do painel dependem da janela.
