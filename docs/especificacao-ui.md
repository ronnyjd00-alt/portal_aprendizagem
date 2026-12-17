# Especificação comum de interface

A versão completa e atualizada está no documento "Prompts: onboarding e página inicial"
(https://claude.ai/artifact/5dpgN7XHMD7DENRcuDDjaN), seção "Especificação comum".
Este arquivo resume o que já existe no código para os dois agentes (Claude e Antigravity).

## O que a base comum entrega (src/shared)

| Peça | Onde | Como usar |
| --- | --- | --- |
| Temas Noite e Dia | `shared/theme/tokens.css`, `shared/theme/theme.ts` | `applyTheme('night' \| 'day')`; tokens `--bg-0`, `--surface`, `--primary`, `--accent`, `--xp`, `--streak` etc. |
| Fontes | `tokens.css` (@fontsource) | `var(--font-title)` (Outfit), `var(--font-body)` (Inter), `var(--font-code)` |
| Componentes | `shared/ui` | `Button`, `Card` (`tilt`), `SelectCard`, `Chip`, `ProgressBar`, `SegmentedProgress`, `Sheet`, `Toast`, `SpeechBubble`, `CountUp`, `celebrate()` |
| Cena viva | `shared/scene/LivingScene` | fundo com paralaxe, luzes/folhas, fumaça; segue o mouse e a inclinação |
| Mascote viva | `shared/mascot/Mascot` | `<Mascot mood size celebrateKey />` respira, olha para o cursor, pula ao mudar `celebrateKey` |
| Idioma | `shared/i18n.ts`, `shared/locale/detect.ts` | `useTranslation('<arquivo>')`; cada `src/i18n/<língua>/<arquivo>.json` vira um namespace sozinho |
| Seletores | `shared/LangThemeSwitch` | `<LangSwitch />`, `<ThemeSwitch />`, `setTheme()` |
| Perfil | `shared/profile` | `loadProfile`, `saveProfile`, `updateProfile`, `useProfile`, `buildPlan`, `visibleTracks`, `TRACKS`, `SOON_CATEGORIES`, `dailyGoalXp` |
| Medição | `shared/analytics.ts` | `track('onboarding_step_view', { step })` |
| Login provisório | `shared/auth.ts` | `signInWithGoogle()`, `signInWithEmail(email)` |

Vitrine de todos os componentes: http://127.0.0.1:5173/dev/ui

## Rotas

`/` decide entre `/bem-vindo` e `/inicio`. O onboarding é carregado de `src/features/onboarding/index.tsx`
(export `Onboarding({ onDone })`) assim que esse arquivo existir; até lá aparece um substituto.
O jogo de SQL do protótipo está em `/trilha/sql/mapa`.

## Quem edita o quê

- Antigravity: `src/features/onboarding/**`, `src/i18n/*/onboarding.json`, `public/onboarding/**`.
- Claude: `src/shared/**`, `src/features/{home,track,profile,dev,legal,sql-legacy}/**`, `src/i18n/*/{common,home}.json`,
  `src/App.tsx`, `src/main.tsx`, `package.json`.
