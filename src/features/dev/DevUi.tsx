import { useState } from 'react';
import { LivingScene } from '../../shared/scene/LivingScene';
import { Mascot } from '../../shared/mascot/Mascot';
import { Button, Card, Chip, CountUp, ProgressBar, SegmentedProgress, SelectCard, Sheet, SpeechBubble, Toast, celebrate } from '../../shared/ui';
import { LangSwitch, ThemeSwitch } from '../../shared/LangThemeSwitch';

// Vitrine dos componentes comuns (/dev/ui). Só para quem constrói o portal; não aparece no menu.
export function DevUi() {
  const [sel, setSel] = useState<string[]>(['sql']);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState(false);
  const [xp, setXp] = useState(1240);
  const [jump, setJump] = useState(0);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <div className="ui-root" style={{ position: 'relative' }}>
      <div style={{ position: 'relative', height: 360 }}>
        <LivingScene />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', gap: 16, padding: 32, zIndex: 3 }}>
          <Mascot size={150} celebrateKey={jump || undefined} />
          <SpeechBubble text={jump ? 'Isso! Mais uma conquista.' : 'Oi! Esta é a vitrine dos componentes.'} />
        </div>
      </div>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: 32, display: 'grid', gap: 28 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><ThemeSwitch /><LangSwitch /></div>
        <section style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Button onClick={() => { setJump((j) => j + 1); celebrate(); }}>Primário + confete</Button>
          <Button variant="secondary" onClick={() => setSheet(true)}>Abrir sheet</Button>
          <Button variant="ghost" onClick={() => setToast(true)}>Mostrar toast</Button>
          <Button loading>Carregando</Button>
          <Button disabled>Desabilitado</Button>
        </section>
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 14 }}>
          {['sql', 'python', 'excel', 'powerbi'].map((id) => (
            <SelectCard key={id} selected={sel.includes(id)} onToggle={() => toggle(id)}>
              <strong>{id.toUpperCase()}</strong>
              <div className="t2" style={{ fontSize: 13, marginTop: 4 }}>Cartão selecionável</div>
            </SelectCard>
          ))}
        </section>
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 16 }}>
          <Card tilt>
            <h3>Card com inclinação 3D</h3>
            <p className="t2">Passe o mouse por cima.</p>
            <ProgressBar value={0.33} label="Progresso do mundo" />
          </Card>
          <Card>
            <h3>XP: <CountUp value={xp} /></h3>
            <Button variant="secondary" onClick={() => setXp((x) => x + 50)}>+50 XP</Button>
          </Card>
          <Card>
            <h3>Passos</h3>
            <SegmentedProgress total={9} current={3} label="Onboarding" />
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><Chip selected>18–24</Chip><Chip>25–34</Chip><Chip static>Em breve</Chip></div>
          </Card>
        </section>
      </div>
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Salve seu progresso">
        <p className="t2">Exemplo de painel que sobe de baixo.</p>
        <Button block onClick={() => setSheet(false)}>Fechar</Button>
      </Sheet>
      <Toast open={toast} message="Detectamos Brasil · Português." action="Trocar" onClose={() => setToast(false)} />
    </div>
  );
}
