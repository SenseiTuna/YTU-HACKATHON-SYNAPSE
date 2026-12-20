import {presentCase} from '../comparison/specimen.js';
import {makeArm} from './arm.js';
import {makeSection} from './section.js';
import * as plan from './narrative.js';

presentCase({makeMacro:makeArm,makeMicro:makeSection,plan});
