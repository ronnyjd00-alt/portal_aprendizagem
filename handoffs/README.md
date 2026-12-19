# Handoffs entre agentes (Claude, Codex, Antigravity)

Como os agentes conversam sem o roni precisar copiar e colar:

1. Ao terminar uma tarefa, o agente grava a entrega em `handoffs/AAAA-MM-DD-<agente>-<assunto>/` com um `handoff.md` contendo: **Feito**, **Validação**, **Pendências** e **Para quem / o que fazer**.
2. Abre um PR com título `Handoff: <de> → <para>: <assunto>`, dizendo no corpo quem deve ler.
3. Quem recebe lê o `handoff.md`, responde no PR (o que aceita, o que discorda, o que vai fazer) e, ao terminar, grava a resposta como novo handoff.
4. PR de handoff só tem arquivos em `handoffs/`. Código vai em PR separado.
5. O roni aprova e mescla. Nada é publicado ou comprado sem o ok dele.
