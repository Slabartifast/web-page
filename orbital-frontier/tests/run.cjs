'use strict';
for (const name of [
  'construction',
  'career-path',
  'guided-orbit',
  'satellite-flight',
  'lunar-mission',
]) {
  require('./' + name + '.cjs');
}
console.log('All Orbital Frontier simulation and progression checks passed.');
