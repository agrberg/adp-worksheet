const dollarFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export const formatDollars = (value: number): string => dollarFormat.format(value);

export const formatPercent = (value: number): string => `${value.toFixed(2)}%`;

export const formatPoints = (value: number): string => `${Math.abs(value).toFixed(2)} points`;
