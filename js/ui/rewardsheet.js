import { COPY } from './copy.js';

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name]));
export const percentText = (share) => `${Math.round(share * 1000) / 10}%`;
export const timesText = (value) => `x${Number(value.toFixed(2))}`; // two decimals at most

// Santa's list as its own part of a maths line (Run B1)
const listText = (row) => (row.list ? fill(COPY.rewardMathsList, { value: percentText(row.list) }) : '');
// The maths line for one resident: base, happiness bonus, multiplier, Holiday spirit, final chance
export const offerMaths = (row) => fill(row.luck ? COPY.rewardMathsLuck : COPY.rewardMaths, { base: percentText(row.base), bonus: percentText(row.bonus), luck: percentText(row.luck || 0), multiplier: timesText(row.multiplier), spirit: (row.spirit ? fill(COPY.rewardMathsSpirit, { value: percentText(row.spirit) }) : '') + listText(row), chance: percentText(row.chance) });
export const deliveryMaths = (delivery) => fill(COPY.rewardDeliveryMaths, { base: percentText(delivery.base), multiplier: timesText(delivery.multiplier), list: listText(delivery), chance: percentText(delivery.chance) });
