import { fmt } from '../utils';
import { Phone, Hospital, BarChart3, TrendingUp } from 'lucide-react';

const iconMap = {
  phone: Phone,
  hospital: Hospital,
  chart: BarChart3,
  trend: TrendingUp,
};

export default function KpiCards({ data }) {
  if (!data) return null;

  const cards = [
    {
      label: 'Total de Registros (2024)',
      value: fmt(data.total_registros),
      detail: 'Ambas as fontes combinadas',
      color: 'purple',
      icon: 'chart',
    },
    {
      label: 'Denúncias — Disque 100',
      value: fmt(data.disque100?.total),
      detail: `UF com mais casos: ${data.disque100?.uf_mais_casos?.uf} (${fmt(data.disque100?.uf_mais_casos?.total)})`,
      color: 'blue',
      icon: 'phone',
    },
    {
      label: 'Notificações — SINAN',
      value: fmt(data.sinan?.total),
      detail: `UF com mais casos: ${data.sinan?.uf_mais_casos?.uf} (${fmt(data.sinan?.uf_mais_casos?.total)})`,
      color: 'red',
      icon: 'hospital',
    },
    {
      label: 'Mês Mais Crítico',
      value: data.disque100?.mes_mais_casos?.mes,
      detail: `Disque 100: ${fmt(data.disque100?.mes_mais_casos?.total)} | SINAN: ${fmt(data.sinan?.mes_mais_casos?.total)}`,
      color: 'green',
      icon: 'trend',
    },
  ];

  return (
    <div className="kpi-grid">
      {cards.map((card, i) => {
        const Icon = iconMap[card.icon];
        return (
          <div className={`kpi-card ${card.color}`} key={i}>
            <div className="kpi-label">
              {Icon && <Icon size={14} />}
              {card.label}
            </div>
            <div className="kpi-value">{card.value}</div>
            <div className="kpi-detail">{card.detail}</div>
          </div>
        );
      })}
    </div>
  );
}
