/** The opposition. One file each in ./rivals/, all drawn facing +x in head space (the rig mirrors them). */
import type { RivalArt } from '../core/types.ts';
import { algorithm } from './rivals/algorithm.ts';
import { catfish } from './rivals/catfish.ts';
import { chad } from './rivals/chad.ts';
import { cologne } from './rivals/cologne.ts';
import { marmoreo } from './rivals/marmoreo.ts';
import { pete } from './rivals/pete.ts';
import { slim } from './rivals/slim.ts';

export const RIVAL_ART: Record<string, RivalArt> = { chad, slim, pete, cologne, marmoreo, catfish, algorithm };
