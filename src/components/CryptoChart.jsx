import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { safeConsole } from '../utils/console';

const CryptoChart = ({ chartData, className = '', compact = false }) => {
  safeConsole.log('CryptoChart received chartData:', JSON.stringify(chartData, null, 2));
  
  if (!chartData || !chartData.data || !chartData.data.prices) {
    safeConsole.log('CryptoChart: Missing required data structure', {
      hasChartData: !!chartData,
      hasData: !!(chartData?.data),
      hasPrices: !!(chartData?.data?.prices),
      pricesLength: chartData?.data?.prices?.length,
      dataKeys: chartData?.data ? Object.keys(chartData.data) : 'no data object'
    });
    return null;
  }

  const { data, metadata } = chartData;
  const { coin, timeframe, prices, statistics } = data;
  
  // Prepare data for Recharts
  const chartPoints = prices.map((point, index) => ({
    index,
    price: point.price,
    timestamp: point.timestamp,
    date: point.date,
    time: point.time,
    // Format display labels based on timeframe
    displayLabel: timeframe === '1d' ? 
      new Date(point.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) :
      new Date(point.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }));

  // Determine chart color based on price movement
  const isPositive = statistics.priceChangePercent > 0;
  const chartColor = isPositive ? '#10B981' : '#EF4444'; // green-500 : red-500
  const gradientId = `gradient-${coin}-${Date.now()}`;

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-gray-800 border border-gray-600 rounded-lg p-3 shadow-lg">
          <p className="text-gray-300 text-sm">{data.date}</p>
          {timeframe === '1d' && <p className="text-gray-400 text-xs">{data.time}</p>}
          <p className="text-white font-semibold">
            ${data.price.toLocaleString('en-US', { 
              minimumFractionDigits: 2, 
              maximumFractionDigits: 6 
            })}
          </p>
        </div>
      );
    }
    return null;
  };

  // Compact mode for wallet modal - just the chart
  if (compact) {
    return (
      <div className={`w-full h-full ${className}`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartPoints} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={chartColor} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={chartColor} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" strokeOpacity={0.3} />
            <XAxis 
              dataKey="displayLabel" 
              stroke="#9CA3AF"
              fontSize={10}
              tick={{ fill: '#9CA3AF' }}
              tickLine={{ stroke: '#374151' }}
              axisLine={{ stroke: '#374151' }}
              interval="preserveStartEnd"
            />
            <YAxis 
              stroke="#9CA3AF"
              fontSize={10}
              tick={{ fill: '#9CA3AF' }}
              tickLine={{ stroke: '#374151' }}
              axisLine={{ stroke: '#374151' }}
              domain={['dataMin - dataMin * 0.01', 'dataMax + dataMax * 0.01']}
              tickFormatter={(value) => `$${value.toLocaleString()}`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line 
              type="monotone" 
              dataKey="price" 
              stroke={chartColor}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: chartColor, stroke: '#fff', strokeWidth: 2 }}
              fill={`url(#${gradientId})`}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // Full mode for AI page - with card wrapper and stats
  return (
    <Card className={`bg-gradient-to-br from-gray-800/50 to-gray-900/50 border-gray-700/50 backdrop-blur-sm ${className}`}>
      <CardHeader className="border-b border-gray-700/50 pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center text-lg">
            <Activity className="w-5 h-5 mr-2 text-purple-400" />
            {coin.toUpperCase()} Price Chart
          </CardTitle>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-400 bg-gray-700/50 px-2 py-1 rounded">
              {timeframe.toUpperCase()}
            </span>
            <div className={`flex items-center text-sm ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
              {isPositive ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
              {statistics.priceChangePercent > 0 ? '+' : ''}{statistics.priceChangePercent.toFixed(2)}%
            </div>
          </div>
        </div>
        
        {/* Price Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
          <div>
            <p className="text-gray-400">Current</p>
            <p className="text-white font-semibold">${statistics.currentPrice.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-gray-400">High</p>
            <p className="text-blue-400 font-semibold">${statistics.highPrice.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-gray-400">Low</p>
            <p className="text-blue-400 font-semibold">${statistics.lowPrice.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-gray-400">Change</p>
            <p className={`font-semibold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
              ${statistics.priceChange > 0 ? '+' : ''}{statistics.priceChange.toLocaleString()}
            </p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-4">
        {/* Chart Container */}
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartPoints} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColor} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={chartColor} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" strokeOpacity={0.3} />
              <XAxis 
                dataKey="displayLabel" 
                stroke="#9CA3AF"
                fontSize={12}
                tick={{ fill: '#9CA3AF' }}
                tickLine={{ stroke: '#374151' }}
                axisLine={{ stroke: '#374151' }}
                interval="preserveStartEnd"
              />
              <YAxis 
                stroke="#9CA3AF"
                fontSize={12}
                tick={{ fill: '#9CA3AF' }}
                tickLine={{ stroke: '#374151' }}
                axisLine={{ stroke: '#374151' }}
                domain={['dataMin - dataMin * 0.01', 'dataMax + dataMax * 0.01']}
                tickFormatter={(value) => `$${value.toLocaleString()}`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line 
                type="monotone" 
                dataKey="price" 
                stroke={chartColor}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: chartColor, stroke: '#fff', strokeWidth: 2 }}
                fill={`url(#${gradientId})`}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        {/* Data Source */}
        <div className="mt-4 text-xs text-gray-500 flex items-center justify-between">
          <span>Data: {metadata?.dataPoints || data.prices.length} points • {chartData.source}</span>
          <span>Updated: {new Date(chartData.timestamp).toLocaleTimeString()}</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default CryptoChart;
