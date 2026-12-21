import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { DESTINATION_PRESETS } from '../../data/destinations';
import type { SOSIncident, SafetyZone, ThemeMode } from '../../types/safety';

export default function AnalyticsCharts({
  incidents,
  zones,
  theme,
}: {
  incidents: SOSIncident[];
  zones: SafetyZone[];
  theme: ThemeMode;
}) {
  const axisColor = theme === 'dark' ? '#94a3b8' : '#475569';
  const gridColor = theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(71,85,105,0.12)';
  const tooltipBg = theme === 'dark' ? '#0f172a' : '#ffffff';
  const tooltipBorder = theme === 'dark' ? '#334155' : '#cbd5e1';

  const volumeByRegion = DESTINATION_PRESETS.map((preset) => {
    const items = incidents.filter((i) => i.destinationId === preset.id);
    return {
      name: preset.name.split(' ')[0],
      open: items.filter((i) => i.status !== 'RESOLVED').length,
      resolved: items.filter((i) => i.status === 'RESOLVED').length,
    };
  });

  const zoneDistribution = [
    {
      name: 'Safe',
      count: zones.filter((z) => z.active && z.severity === 'SAFE').length,
      color: '#10b981',
    },
    {
      name: 'Caution',
      count: zones.filter((z) => z.active && z.severity === 'CAUTION').length,
      color: '#f59e0b',
    },
    {
      name: 'Restricted',
      count: zones.filter((z) => z.active && z.severity === 'RESTRICTED').length,
      color: '#ef4444',
    },
  ];

  const slaData = [
    { status: 'Open', count: incidents.filter((i) => i.status === 'OPEN').length },
    { status: 'Ack', count: incidents.filter((i) => i.status === 'ACKNOWLEDGED').length },
    { status: 'Dispatch', count: incidents.filter((i) => i.status === 'DISPATCHED').length },
    { status: 'Resolved', count: incidents.filter((i) => i.status === 'RESOLVED').length },
  ];

  return (
    <section className="panel p-5 space-y-4" aria-labelledby="analytics-heading">
      <div className="flex items-center justify-between border-b border-line-subtle pb-3">
        <div>
          <h2 id="analytics-heading" className="text-sm font-bold text-ink-primary flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand" />
            Safety & SLA Response Analytics
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Live incident distribution across regions, active geofence severity, and dispatch funnel.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Incident volume by region */}
        <div className="panel-elevated p-3.5">
          <h3 className="text-xs font-semibold text-ink-primary mb-2">
            Incident Volume by Region
          </h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={volumeByRegion} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" interval={0} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="open" name="Active" stackId="a" fill="#ef4444" radius={[0, 0, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active geofence zone distribution */}
        <div className="panel-elevated p-3.5">
          <h3 className="text-xs font-semibold text-ink-primary mb-2">
            Active Geofence Risk Mix
          </h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneDistribution} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" interval={0} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Zones" radius={[6, 6, 0, 0]}>
                  {zoneDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dispatch workflow funnel */}
        <div className="panel-elevated p-3.5">
          <h3 className="text-xs font-semibold text-ink-primary mb-2">
            Incident Triage Pipeline
          </h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={slaData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="status" interval={0} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Incidents" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
