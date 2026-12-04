import {createComponentImplementation} from '@a2ui/react';
import {Text} from '@chakra-ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Area, AreaChart as RechartsAreaChart, CartesianGrid, Legend, Line, LineChart as RechartsLineChart, Tooltip, XAxis, YAxis} from 'recharts';
import {axisLabel, useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {AreaChartApi, LineChartApi} from './catalog/apis';
import {Waiting, finite, isPending, rowsOf, seriesOf} from './common';
import {PlainTable, cap} from './plain-table';
import {Switchable} from './switchable';
import type {View} from './switchable';

const blank = (v: unknown, show: (n: number) => string) => (finite(v) ? show(v) : '');

/** One or two lines over time, switchable to an area or a table. `normalize` indexes each line to 100 at its first point. */
export const ChakraLineChart = createComponentImplementation(LineChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {format} = useFormatter();
  const rows = rowsOf(props.data);
  const series = seriesOf(props.series, 2);
  const norm = props.normalize === true;
  const x = props.x;
  // Indexing to 100 at the first point lets two different units share one axis.
  const data = rows.map(r => {
    const o: Record<string, unknown> = {[x]: r[x]};
    for (const s of series) {
      const base = Number(rows[0]?.[s.key]) || 1;
      o[s.key] = norm ? (Number(r[s.key]) / base) * 100 : Number(r[s.key]);
    }
    return o;
  });
  const chart = useChart({data, series: series.map((s, i) => ({name: s.key, color: chartColors[i % chartColors.length] ?? 'blue.solid', label: s.label}))});
  const yfmt = (v: number) => (norm ? String(Math.round(v)) : format(v, props.format ?? 'int'));
  const title = props.title ? String(props.title) : undefined;
  if (isPending(props.data)) return <Waiting title={title} />;
  const note = norm ? (
    <Text fontSize="sm" color="fg.muted" mb="1">
      Each line indexed to 100 at its first point
    </Text>
  ) : null;
  const axes = (
    <>
      <CartesianGrid stroke={chart.color('border.muted')} vertical={false} />
      <XAxis dataKey={chart.key(x)} axisLine={false} tickLine={false} tickFormatter={axisLabel} />
      <YAxis axisLine={false} tickLine={false} domain={['auto', 'auto']} tickFormatter={yfmt} width={64} />
      <Tooltip animationDuration={100} cursor={false} content={<Chart.Tooltip />} />
    </>
  );
  const line = (
    <Chart.Root chart={chart} h="280px">
      <RechartsLineChart responsive data={chart.data} margin={{left: 8, right: 16}}>
        {axes}
        {chart.series.map(s => (
          <Line key={String(s.name)} isAnimationActive={false} dataKey={chart.key(String(s.name))} stroke={chart.color(s.color)} strokeWidth={2.5} dot={{r: 3, fill: chart.color(s.color)}} />
        ))}
        <Legend content={<Chart.Legend />} />
      </RechartsLineChart>
    </Chart.Root>
  );
  const area = (
    <Chart.Root chart={chart} h="280px">
      <RechartsAreaChart responsive data={chart.data} margin={{left: 8, right: 16}}>
        {axes}
        {chart.series.map(s => (
          <Area key={String(s.name)} type="monotone" isAnimationActive={false} dataKey={chart.key(String(s.name))} stroke={chart.color(s.color)} strokeWidth={2} fill={chart.color(s.color)} fillOpacity={0.2} />
        ))}
        <Legend content={<Chart.Legend />} />
      </RechartsAreaChart>
    </Chart.Root>
  );
  const table = (
    <PlainTable
      cols={[{label: cap(x)}, ...series.map(s => ({label: s.label, num: true}))]}
      rows={data.map(r => [axisLabel(r[x]), ...series.map(s => blank(r[s.key], n => (norm ? n.toFixed(1) : format(n, props.format ?? 'int'))))])}
    />
  );
  const views: View[] = [
    {id: 'line', label: 'Line', node: <>{note}{line}</>},
    {id: 'area', label: 'Area', node: <>{note}{area}</>},
    {id: 'table', label: 'Table', node: table},
  ];
  return <Switchable title={title} views={views} />;
});

/** Up to three areas over time, optionally stacked, switchable to a line (unstacked only) or a table. */
export const ChakraAreaChart = createComponentImplementation(AreaChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {format} = useFormatter();
  const rows = rowsOf(props.data);
  const series = seriesOf(props.series, 3);
  const x = props.x;
  const data = rows.map(r => ({[x]: r[x], ...Object.fromEntries(series.map(s => [s.key, Number(r[s.key])]))}));
  const chart = useChart({
    data,
    series: series.map((s, i) => ({name: s.key, color: chartColors[i % chartColors.length] ?? 'blue.solid', label: s.label, stackId: props.stacked ? 'a' : undefined})),
  });
  const title = props.title ? String(props.title) : undefined;
  if (isPending(props.data)) return <Waiting title={title} />;
  const yfmt = (v: number) => format(v, props.format ?? 'int');
  const axes = (
    <>
      <CartesianGrid stroke={chart.color('border.muted')} vertical={false} />
      <XAxis dataKey={chart.key(x)} axisLine={false} tickLine={false} tickFormatter={axisLabel} />
      <YAxis axisLine={false} tickLine={false} tickFormatter={yfmt} width={64} />
      <Tooltip animationDuration={100} cursor={false} content={<Chart.Tooltip />} />
    </>
  );
  const area = (
    <Chart.Root chart={chart} h="280px">
      <RechartsAreaChart responsive data={chart.data} margin={{left: 8, right: 16}}>
        {axes}
        {chart.series.map(s => (
          <Area
            key={String(s.name)}
            type="monotone"
            isAnimationActive={false}
            dataKey={chart.key(String(s.name))}
            stackId={s.stackId}
            stroke={chart.color(s.color)}
            strokeWidth={2}
            fill={chart.color(s.color)}
            fillOpacity={0.25}
          />
        ))}
        {series.length > 1 ? <Legend content={<Chart.Legend />} /> : null}
      </RechartsAreaChart>
    </Chart.Root>
  );
  const line = (
    <Chart.Root chart={chart} h="280px">
      <RechartsLineChart responsive data={chart.data} margin={{left: 8, right: 16}}>
        {axes}
        {chart.series.map(s => (
          <Line key={String(s.name)} isAnimationActive={false} dataKey={chart.key(String(s.name))} stroke={chart.color(s.color)} strokeWidth={2.5} dot={{r: 3, fill: chart.color(s.color)}} />
        ))}
        {series.length > 1 ? <Legend content={<Chart.Legend />} /> : null}
      </RechartsLineChart>
    </Chart.Root>
  );
  const table = (
    <PlainTable
      cols={[{label: cap(x)}, ...series.map(s => ({label: s.label, num: true}))]}
      rows={data.map(r => [axisLabel(r[x]), ...series.map(s => blank(r[s.key], yfmt))])}
    />
  );
  // A stacked area is a composition over time: a line would drop the stacking, so it is not offered.
  const views: View[] = [{id: 'area', label: 'Area', node: area}];
  if (!props.stacked) views.push({id: 'line', label: 'Line', node: line});
  views.push({id: 'table', label: 'Table', node: table});
  return <Switchable title={title} views={views} />;
});
