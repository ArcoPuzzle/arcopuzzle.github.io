import { COPY } from './copy.js';

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name]));
export const percentText = (share) => `${Math.round(share * 1000) / 10}%`;
export const timesText = (value) => `x${Number(value.toFixed(2))}`; // two decimals at most

// Holiday spirit as its own part of a maths line
const spiritText = (row) => (row.spirit ? fill(COPY.rewardMathsSpirit, { value: percentText(row.spirit) }) : '');
// The maths line for one resident: base, happiness bonus, multiplier, Holiday spirit, final chance
export const offerMaths = (row) => fill(row.luck ? COPY.rewardMathsLuck : COPY.rewardMaths, { base: percentText(row.base), bonus: percentText(row.bonus), luck: percentText(row.luck || 0), multiplier: timesText(row.multiplier), spirit: spiritText(row), chance: percentText(row.chance) });
export const deliveryMaths = (delivery) => fill(COPY.rewardDeliveryMaths, { base: percentText(delivery.base), multiplier: timesText(delivery.multiplier), spirit: spiritText(delivery), chance: percentText(delivery.chance) });
