# Regras de gamificação

Objetivo: fazer a pessoa **voltar todo dia** e **aprender de verdade**, sem punir quem erra.
Implementado em [`src/engine/progress.ts`](../src/engine/progress.ts) e testado em `tests/progress.test.ts`.

## No protótipo

| Mecânica | Regra | Efeito psicológico |
|---|---|---|
| XP | +10 acerto de primeira; +5 acerto depois de errar; +20 ao concluir; +15 se perfeito | Recompensa imediata e frequente |
| Combo 🔥 | A cada 3 acertos seguidos de primeira, +5 XP, som e animação | Flow, "só mais uma" |
| Estrelas | 3 = sem erros; 2 = até 2 erros; 1 = concluiu | Motivo para rejogar uma fase |
| Meta diária | 50 XP (≈ 1 fase) | Compromisso pequeno e alcançável |
| Ofensiva (streak) | +1 dia quando bate a meta; zera se passar um dia sem bater | Aversão à perda: o principal motor do "voltar amanhã" |
| Protetor 🧊 | Começa com 1; ganha +1 a cada 7 dias de ofensiva (máx. 2); salva 1 dia perdido | Evita que um dia ruim faça a pessoa desistir de vez |
| Revisão espaçada | Erro → reaparece amanhã; acertos empurram para 3, 7, 14, 30 dias; depois sai | Aprendizado real (repetição espaçada) e um motivo diário para abrir o app |
| Repetir o erro | Passo errado volta no fim da lição | Ninguém termina a fase sem ter acertado tudo uma vez |
| Sem vidas/corações | Errar não bloqueia | Acolhedor: o erro faz parte, como pediu o conceito do portal |

## Próximas (precisam de login/servidor)

| Mecânica | Ideia |
|---|---|
| Ligas semanais | Grupos de 20 a 30 pessoas por XP da semana; os 5 primeiros sobem, os 5 últimos descem |
| Notificação/e-mail | Lembrete às 20h se a meta não foi batida, falando da ofensiva ("sua ofensiva de 6 dias está em risco") |
| Dificuldade adaptativa | Se acerta tudo de primeira, pula para o desafio; se erra o mesmo conceito 2x, injeta um passo extra de reforço |
| Conquistas | "Caçador de NULL", "Sem erros 5 fases seguidas", "Madrugador" |
| Baú de recompensa | Ao vencer chefe: item cosmético para a Rubi (chapéu, cor do cachecol) |
| Vídeo especial | Ao vencer o chefe do mundo, um vídeo curto da Rubi celebrando (o único vídeo gerado do mundo) |

## Métricas para saber se está funcionando
D1 e D7 (retenção), % de dias com meta batida, tamanho médio da ofensiva, taxa de conclusão por fase,
e os passos com mais erro (sinal de conteúdo confuso, não de aluno fraco).
