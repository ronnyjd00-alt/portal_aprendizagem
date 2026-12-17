# Plano do portal

## 1. O problema que estamos resolvendo

- **Custo**: vídeo gerado por IA custa ~320 créditos por 1m20s. Com dezenas de fases por trilha, isso trava o projeto antes de existir.
- **Conteúdo raso**: pedir "a aula de SQL" para uma IA gera algo genérico, que pula pontos importantes e gera retrabalho.
- **Retenção**: o aluno precisa *querer* voltar todo dia, e precisa *de fato* aprender.

## 2. Decisões

| Tema | Decisão | Por quê |
|---|---|---|
| Formato das aulas | Lições interativas em passos curtos (estilo Brilliant), não vídeo | Aprender fazendo fixa mais, e custa zero por aluno |
| Mascote | Rubi, raposa em SVG animado por CSS + voz do navegador (Web Speech API) | Personalidade sem custo de geração. Dá para trocar por Rive/Lottie depois |
| Vídeo gerado | Só em momentos especiais: trailer da trilha, vitória sobre chefe de mundo | ~1 vídeo por mundo em vez de 1 por aula |
| Mapa | Cenário + caminho + fases em código (SVG). Opcional: 1 ilustração de IA por mundo como fundo | Imagem custa pouco; as fases por cima continuam sendo código, fácil de expandir |
| Prática | SQL roda **no navegador** (SQLite via WebAssembly). Python virá com Pyodide | Exercício de verdade, corrigido pelo resultado, sem servidor |
| Correção | Compara o resultado da consulta do aluno com o da solução oficial | Aceita respostas equivalentes escritas de jeitos diferentes |
| Conteúdo | Currículo fechado → modelo fixo de lição → fontes oficiais coladas no pedido → teste automático | Ver `curriculo-sql.md` e `modelo-de-licao.md` |
| Escopo inicial | **Uma trilha (SQL), um mundo**, validar retenção antes de abrir outras | Evita espalhar esforço em 6 trilhas pela metade |

## 3. Stack e custo mensal

| Peça | Escolha | Custo |
|---|---|---|
| Front-end | Vite + React + TypeScript, site estático | R$ 0 |
| Hospedagem | GitHub Pages, Netlify ou Vercel (plano grátis) | R$ 0 |
| Banco para exercícios | sql.js (SQLite WASM) no aparelho do aluno | R$ 0 |
| Progresso | `localStorage` no protótipo → Supabase (plano grátis; conferir os limites atuais) quando tiver login e ligas | R$ 0 no início |
| Voz | Web Speech API do navegador | R$ 0 |
| Ilustração de mundo (opcional) | 1 imagem por mundo | poucos créditos |
| Vídeo especial (opcional) | 1 por mundo | ~320 créditos por mundo, quando fizer sentido |

## 4. Roteiro

**Fase A — Protótipo (este PR)**
Mundo 1 de SQL com 8 fases jogáveis + 4 planejadas, mapa, ofensiva, meta diária, XP, combo, estrelas, revisão espaçada, mascote.

**Fase B — Validar com pessoas reais (2 a 3 semanas)**
- Publicar o site (GitHub Pages) e mandar para 10 a 30 pessoas do público-alvo.
- Medir: % que termina a fase 1, % que volta no dia seguinte (D1), % que volta em 7 dias (D7), fases por sessão, onde mais erram.
- Meta para seguir: D1 ≥ 40% e D7 ≥ 20%. Se ficar abaixo, ajustar o conteúdo/jogo antes de criar mais trilhas.
- Analytics simples e grátis: Plausible/Umami self-host ou eventos no Supabase.

**Fase C — Completar SQL**
Mundo 1 fases 9 a 12 (agregações), Mundos 2 a 5 (ver `curriculo-sql.md`). Login + progresso na nuvem (Supabase). Ligas semanais.

**Fase D — Segunda trilha**
Python (Pyodide) ou Excel, reaproveitando o mesmo motor e o mesmo modelo de lição. Idiomas pedem tipos de passo novos (ouvir, falar, traduzir), então ficam depois.

## 5. O que o protótipo anterior (PlayQuest) ensinou

Mantemos: hub com cards por tema, trilhas por carreira (Analista, Engenheiro, DBA), mascote, fontes oficiais visíveis.
Mudamos: o mapa é a tela principal (em tela cheia), cada fase tem uma lição completa com exercícios que rodam de verdade, e o erro vira revisão no dia seguinte.
As trilhas por carreira entram como **mundos** do currículo (ver `curriculo-sql.md`).
