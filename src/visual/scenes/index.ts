import type { SceneId } from '../../data/compounds';
import { createFlow } from './flow';
import { createFluid } from './fluid';
import { createGraph } from './graph';
import { createHorizon } from './horizon';
import { createLattice } from './lattice';
import { createNebula } from './nebula';
import type { SceneContext, SceneModule } from './types';

const REGISTRY: Record<SceneId, (ctx: SceneContext) => SceneModule> = {
  lattice: createLattice,
  fluid: createFluid,
  flow: createFlow,
  graph: createGraph,
  nebula: createNebula,
  horizon: createHorizon,
};

export function createScene(id: SceneId, ctx: SceneContext): SceneModule {
  return REGISTRY[id](ctx);
}

export type { SceneContext, SceneModule } from './types';
