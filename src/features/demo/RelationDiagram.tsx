import { computeRelationRows, type DemoJoin, type DemoScene } from './scenes';

interface RelationDiagramProps {
  scene: DemoScene;
  picked: DemoJoin | '';
}

export function RelationDiagram({ scene, picked }: RelationDiagramProps) {
  const rows = computeRelationRows(scene);

  return (
    <section className="demo-relation" aria-label={`Relação entre ${scene.left} e ${scene.right}`}>
      <div className="demo-relation-head">
        <span className="demo-table-tag">
          <b>{scene.left}</b>
          <code>id</code>
        </span>
        <span className="demo-relation-link" aria-hidden="true">
          <span>a.id = b.{scene.key}</span>
        </span>
        <span className="demo-table-tag demo-table-tag-right">
          <b>{scene.right}</b>
          <code>{scene.key}</code>
        </span>
      </div>

      <ul className="demo-relation-list">
        {rows.map((row) => {
          const isExcluded = picked === 'INNER JOIN' && !row.hasMatch;
          const isKeptNull = picked === 'LEFT JOIN' && !row.hasMatch;
          const itemClasses = [
            'demo-relation-row',
            !row.hasMatch ? 'is-unmatched' : 'is-matched',
            isExcluded ? 'is-excluded' : '',
            isKeptNull ? 'is-kept-null' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <li key={row.id} className={itemClasses}>
              <div className="demo-rel-person">
                <span className="demo-rel-id">{row.id}</span>
                <span className="demo-rel-name">{row.name}</span>
              </div>

              <span className="demo-rel-arrow" aria-hidden="true">
                {row.hasMatch ? '→' : '✕'}
              </span>

              <div className="demo-rel-targets">
                {row.hasMatch ? (
                  row.matchedIds.map((targetId) => (
                    <span key={targetId} className="demo-pill demo-pill-match">
                      #{targetId}
                    </span>
                  ))
                ) : (
                  <span
                    className={`demo-pill ${
                      isExcluded
                        ? 'demo-pill-removed'
                        : isKeptNull
                          ? 'demo-pill-null'
                          : 'demo-pill-empty'
                    }`}
                  >
                    {isExcluded
                      ? 'Fora do resultado'
                      : isKeptNull
                        ? 'Mantido · NULL'
                        : scene.emptyLabel}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
