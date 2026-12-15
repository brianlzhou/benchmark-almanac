// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'MCVD',
    score: 54.3,
    setting: 'Unified training, with property inference',
    metrics: { mass: 52.6, friction: 52.6, elasticity: 53.1, deformability: 58.9 },
  },
  {
    model: 'DeiT-mlp',
    score: 53.3,
    setting: 'Unified training, with property inference',
    metrics: { mass: 50.5, friction: 54.2, elasticity: 52.1, deformability: 56.3 },
  },
  {
    model: 'ResNet-mlp',
    score: 52.2,
    setting: 'Unified training, with property inference',
    metrics: { mass: 48, friction: 50.5, elasticity: 55.2, deformability: 55.2 },
  },
  {
    model: 'VGG-mlp',
    score: 51.8,
    setting: 'Unified training, with property inference',
    metrics: { mass: 53.6, friction: 50, elasticity: 51.6, deformability: 52.1 },
  },
  {
    model: 'ALOE',
    score: 51.9,
    setting: 'Unified training, with property inference',
    metrics: { mass: 52.1, friction: 52.1, elasticity: 51.6, deformability: 51.6 },
  },
  {
    model: 'SlotFormer',
    score: 52.2,
    setting: 'Unified training, with property inference',
    metrics: { mass: 53.6, friction: 50.5, elasticity: 52.6, deformability: 52.1 },
  },
  {
    model: 'DPI-Net',
    score: 53,
    setting: 'Unified training, with property inference, true 3D state and true properties',
    metrics: { mass: 52.1, friction: 53.8, elasticity: 51, deformability: 55.1 },
  },
  {
    model: 'MCVD',
    score: 54.3,
    setting: 'Separate training, with property inference',
    metrics: { mass: 54.2, friction: 52.6, elasticity: 52.6, deformability: 57.8 },
  },
  {
    model: 'DeiT-mlp',
    score: 55.4,
    setting: 'Separate training, with property inference',
    metrics: { mass: 56.3, friction: 52.6, elasticity: 55.2, deformability: 57.3 },
  },
  {
    model: 'ResNet-mlp',
    score: 55.1,
    setting: 'Separate training, with property inference',
    metrics: { mass: 54.7, friction: 52.1, elasticity: 54.2, deformability: 59.4 },
  },
  {
    model: 'VGG-mlp',
    score: 55.5,
    setting: 'Separate training, with property inference',
    metrics: { mass: 55.2, friction: 52.6, elasticity: 52.6, deformability: 61.5 },
  },
  {
    model: 'ALOE',
    score: 53.4,
    setting: 'Separate training, with property inference',
    metrics: { mass: 53.1, friction: 56.8, elasticity: 52.6, deformability: 51 },
  },
  {
    model: 'SlotFormer',
    score: 56.7,
    setting: 'Separate training, with property inference',
    metrics: { mass: 58.9, friction: 54.2, elasticity: 58.3, deformability: 55.2 },
  },
  {
    model: 'DPI-Net',
    score: 60.2,
    setting: 'Separate training, with property inference, true 3D state and true properties',
    metrics: { mass: 75.9, friction: 52.5, elasticity: 52.1, deformability: 60.2 },
  },
  {
    model: 'MCVD',
    score: 54.3,
    setting: 'Separate training, without property inference',
    metrics: { mass: 53.1, friction: 54.2, elasticity: 51.6, deformability: 58.3 },
  },
  {
    model: 'DeiT-mlp',
    score: 54.1,
    setting: 'Separate training, without property inference',
    metrics: { mass: 55, friction: 52.6, elasticity: 55.2, deformability: 53.6 },
  },
  {
    model: 'ResNet-mlp',
    score: 54.8,
    setting: 'Separate training, without property inference',
    metrics: { mass: 54.2, friction: 52.1, elasticity: 54.7, deformability: 58.3 },
  },
  {
    model: 'VGG-mlp',
    score: 55.1,
    setting: 'Separate training, without property inference',
    metrics: { mass: 56.3, friction: 51.6, elasticity: 52.6, deformability: 59.9 },
  },
  {
    model: 'ALOE',
    score: 52.5,
    setting: 'Separate training, without property inference',
    metrics: { mass: 52.6, friction: 53.1, elasticity: 53.1, deformability: 51 },
  },
  {
    model: 'SlotFormer',
    score: 56.2,
    setting: 'Separate training, without property inference',
    metrics: { mass: 57.3, friction: 54.2, elasticity: 56.8, deformability: 56.3 },
  },
  {
    model: 'DPI-Net',
    score: 57.5,
    setting: 'Separate training, without property inference, true 3D state, property values masked',
    metrics: { mass: 60.1, friction: 54.7, elasticity: 52.4, deformability: 62.6 },
  },
  { model: 'DeiT-mlp', score: 49, setting: 'Separate training, with property inference, 200 training trials per property' },
  { model: 'ResNet-mlp', score: 50, setting: 'Separate training, with property inference, 200 training trials per property' },
  { model: 'ALOE', score: 50.5, setting: 'Separate training, with property inference, 200 training trials per property' },
  {
    model: 'SlotFormer',
    score: 51.6,
    setting: 'Separate training, with property inference, 200 training trials per property',
  },
  { model: 'DeiT-mlp', score: 53.6, setting: 'Separate training, with property inference, 500 training trials per property' },
  {
    model: 'ResNet-mlp',
    score: 51.6,
    setting: 'Separate training, with property inference, 500 training trials per property',
  },
  { model: 'ALOE', score: 52.1, setting: 'Separate training, with property inference, 500 training trials per property' },
  {
    model: 'SlotFormer',
    score: 54.2,
    setting: 'Separate training, with property inference, 500 training trials per property',
  },
  {
    model: 'DeiT-mlp',
    score: 54.7,
    setting: 'Separate training, with property inference, 1000 training trials per property',
  },
  {
    model: 'ResNet-mlp',
    score: 54.7,
    setting: 'Separate training, with property inference, 1000 training trials per property',
  },
  { model: 'ALOE', score: 54.2, setting: 'Separate training, with property inference, 1000 training trials per property' },
  {
    model: 'SlotFormer',
    score: 56.3,
    setting: 'Separate training, with property inference, 1000 training trials per property',
  },
  {
    model: 'DeiT-mlp',
    score: 54.2,
    setting: 'Separate training, with property inference, explicit property estimation as auxiliary task',
  },
  {
    model: 'ResNet-mlp',
    score: 55.7,
    setting: 'Separate training, with property inference, explicit property estimation as auxiliary task',
  },
  {
    model: 'ALOE',
    score: 54.7,
    setting: 'Separate training, with property inference, explicit property estimation as auxiliary task',
  },
  {
    model: 'SlotFormer',
    score: 56.7,
    setting: 'Separate training, with property inference, explicit property estimation as auxiliary task',
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports overall event prediction accuracy across four physical properties. The settings distinguish training and input conditions. DPI-Net sees true 3D states. Tables 3 and 5 add training-size and auxiliary-task comparisons.',
  parts: {
    mass: { name: 'Mass', unit: '%', better: 'higher' },
    friction: { name: 'Friction', unit: '%', better: 'higher' },
    elasticity: { name: 'Elasticity', unit: '%', better: 'higher' },
    deformability: { name: 'Deformability', unit: '%', better: 'higher' },
  },
  benchmark: 'physion-plus-plus',
  terms: 'Results from Tables 2, 3 and 5 on pages 8, 10 and 17 and evaluation protocols on page 7 of arXiv:2306.15668.',
  url: 'https://arxiv.org/abs/2306.15668',
  feed: 'https://arxiv.org/pdf/2306.15668',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '347d0aafca49713bbf0900b54d88588c5bf805fcf19b0dcc8e950156cd21a8db', rows);
  },
};
export default board;
