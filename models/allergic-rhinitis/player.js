import {presentCase} from '../comparison/specimen.js';
import {makeNose} from './nose.js';
import {makeMucosa} from './mucosa.js';
import * as plan from './narrative.js';

presentCase({makeMacro:makeNose,makeMicro:makeMucosa,plan});
