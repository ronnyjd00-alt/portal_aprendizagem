import { computeResultMeta, type DemoJoin, type DemoScene } from './scenes';

interface ResultTableProps {
  scene: DemoScene;
  picked: DemoJoin;
  rows: readonly string[][];
}

export function ResultTable({ scene, picked, rows }: ResultTableProps) {
  const { rowCount, removedNames, keptNullNames, repeatedNames } = computeResultMeta(rows, scene, picked);

  const summaryParts: string[] = [`${rowCount} ${rowCount === 1 ? 'linha' : 'linhas'}`];
  if (removedNames.length > 0) {
    summaryParts.push(`${removedNames.join(', ')} fora da tabela`);
  } else if (keptNullNames.length > 0) {
    summaryParts.push(`${keptNullNames.join(', ')} com NULL`);
  }

  return (
    <div className="demo-result-card">
      <div className="demo-result-head">
        <span className="demo-result-label">Resultado com {picked}</span>
        <span className={`demo-result-badge ${removedNames.length > 0 ? 'is-removed' : 'is-kept'}`}>
          {summaryParts.join(' · ')}
        </span>
      </div>

      <table className="demo-table">
        <caption className="sr-only">
          Tabela de resultado da consulta {picked} entre {scene.left} e {scene.right}
        </caption>
        <thead>
          <tr>
            <th scope="col">Nome</th>
            <th scope="col">{scene.unit}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, id], i) => {
            const isNull = id === 'null';
            const isRepeated = repeatedNames.has(name);
            return (
              <tr
                key={`${name}-${id}-${i}`}
                className={`${isNull ? 'row-null' : ''} ${isRepeated ? 'row-repeated' : ''}`.trim()}
              >
                <td>
                  <span className="demo-cell-name">{name}</span>
                  {isRepeated && <span className="demo-row-note">repete</span>}
                </td>
                <td>
                  {isNull ? (
                    <span className="demo-null-chip">NULL</span>
                  ) : (
                    <span className="demo-num-chip">#{id}</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {removedNames.length > 0 && (
        <p className="demo-removed-note">
          Sumiu da tabela: <b>{removedNames.join(', ')}</b> (sem {scene.unit} em <code>{scene.right}</code>).
        </p>
      )}
    </div>
  );
}
