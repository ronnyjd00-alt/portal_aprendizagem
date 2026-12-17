# Trilha do Saber 🦊

Portal de aprendizado gamificado: fases curtas num mapa, exercícios reais, ofensiva diária e revisão espaçada.
Primeira trilha: **SQL**, Mundo 1 ("Café da Raposa"), com 8 fases jogáveis.

## Rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # valida o conteúdo (toda solução e exemplo roda no banco) e as regras do jogo
npm run build    # gera dist/ estático, pronto para qualquer hospedagem grátis
```

## Como está organizado

| Pasta | O que tem |
|---|---|
| `docs/` | O plano: estratégia e custos, currículo de SQL, modelo de lição, regras de gamificação |
| `src/content/` | Conteúdo puro (dados). `types.ts` é o modelo de lição; `sql/world1.ts` são as fases |
| `src/engine/` | SQLite no navegador (`sql.js`), corretor de consultas, XP/ofensiva/revisão, sons |
| `src/components/` | Mapa, player de lição, tipos de passo, mascote Rubi |
| `tests/` | Testes de conteúdo e de regras |

Comece por [`docs/PLANO.md`](docs/PLANO.md).
