function StatusBadge({ status }) {
  if (!status.configured) {
    return <span className="badge badge-muted">Not configured</span>;
  }
  if (status.connected) {
    return <span className="badge badge-ok">Connected</span>;
  }
  return <span className="badge badge-error">Error</span>;
}

export default function IntegrationCard({ status }) {
  return (
    <section className="card">
      <div className="card-title">
        <h2>{status.name}</h2>
        <StatusBadge status={status} />
      </div>

      {!status.configured && (
        <p className="card-hint">
          Set the required environment variable(s) in <code>.env.local</code> (see{' '}
          <code>.env.example</code>) to connect.
        </p>
      )}

      {status.configured && status.error && <p className="card-error">{status.error}</p>}

      {status.connected && status.metrics?.length > 0 && (
        <div className="metric-row">
          {status.metrics.map((metric) => (
            <div className="metric-tile" key={metric.label}>
              <span className="metric-value">{metric.value}</span>
              <span className="metric-label">{metric.label}</span>
            </div>
          ))}
        </div>
      )}

      {status.connected && (
        <ul className="card-sample">
          {status.sample?.length ? (
            status.sample.map((item, i) => (
              <li key={item.id ?? i}>{item.title ?? item.name ?? JSON.stringify(item)}</li>
            ))
          ) : (
            <li className="empty">Connected, but no records were returned.</li>
          )}
        </ul>
      )}
    </section>
  );
}
