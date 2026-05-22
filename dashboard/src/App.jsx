import { useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { fetchAnalytics } from './api';

export default function App() {
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem('gateway_api_key') || ''
  );
  const [cost, setCost] = useState(null);
  const [usage, setUsage] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    setError('');
    setLoading(true);
    localStorage.setItem('gateway_api_key', apiKey);

    try {
      const [costData, usageData] = await Promise.all([
        fetchAnalytics(apiKey, '/analytics/cost'),
        fetchAnalytics(apiKey, '/analytics/usage'),
      ]);
      setCost(costData);
      setUsage(usageData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const dailyChart = (usage?.daily || []).map((d) => ({
    date: String(d.date).slice(0, 10),
    requests: Number(d.requests),
    tokens: Number(d.tokens),
    cacheHits: Number(d.cache_hits),
  }));

  const providerChart = cost?.byProvider
    ? Object.entries(cost.byProvider).map(([name, v]) => ({
        name,
        cost: v.cost,
        requests: v.requests,
      }))
    : [];

  return (
    <div className="app">
      <header>
        <h1>AI Gateway</h1>
        <p>Cost, usage, and cache savings</p>
      </header>

      <div className="config">
        <input
          type="password"
          placeholder="API key (gw_...)"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
        />
        <button type="button" onClick={load} disabled={loading || !apiKey}>
          {loading ? 'Loading…' : 'Load analytics'}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {cost && (
        <>
          <div className="grid">
            <div className="card">
              <h3>Total spend (30d)</h3>
              <div className="value">${cost.totalCostUsd.toFixed(4)}</div>
            </div>
            <div className="card">
              <h3>Total tokens</h3>
              <div className="value">
                {cost.totalTokens.toLocaleString()}
              </div>
            </div>
            <div className="card">
              <h3>Cache hit rate</h3>
              <div className="value">
                {(cost.cacheHitRate * 100).toFixed(1)}%
              </div>
            </div>
            <div className="card">
              <h3>Est. cache savings</h3>
              <div className="value">
                ${cost.estimatedCacheSavingsUsd.toFixed(4)}
              </div>
            </div>
          </div>

          <div className="chart">
            <h2>Spend by provider</h2>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={providerChart}>
                <CartesianGrid stroke="#2a2f3d" />
                <XAxis dataKey="name" stroke="#9aa0a6" />
                <YAxis stroke="#9aa0a6" />
                <Tooltip
                  contentStyle={{
                    background: '#1a1d27',
                    border: '1px solid #333',
                  }}
                />
                <Bar dataKey="cost" fill="#4f8cff" name="Cost (USD)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {usage && dailyChart.length > 0 && (
        <div className="chart">
          <h2>Daily requests & tokens</h2>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={dailyChart}>
              <CartesianGrid stroke="#2a2f3d" />
              <XAxis dataKey="date" stroke="#9aa0a6" />
              <YAxis stroke="#9aa0a6" />
              <Tooltip
                contentStyle={{
                  background: '#1a1d27',
                  border: '1px solid #333',
                }}
              />
              <Line
                type="monotone"
                dataKey="requests"
                stroke="#4f8cff"
                name="Requests"
              />
              <Line
                type="monotone"
                dataKey="tokens"
                stroke="#34d399"
                name="Tokens"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
