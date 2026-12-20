// Section units and animation time are illustrative. No clinical size or count scale.
export const center = [1.08, .26];
export const stigma = .84;
export const tau = 2 * Math.PI;
export const ease = (a, b, t) => {
  const u = Math.min(1, Math.max(0, (t-a)/(b-a)));
  return u*u*(3-2*u);
};

// x, y, maximum radius. Use the same cortex for either cycle.
const cohort = [
  [-1.93, .04, .235], [-1.48, .51, .17], [-.87, .77, .248], [-.24, .76, .18],
  [-1.66, -.46, .21], [-.62, -1.02, .178], [.05, -.94, .209], [.70, -.92, .14],
];
const additional = [
  [-1.44, -.04, .177], [-1.25, -.82, .137], [-.28,-.72,.116], [.42,-.83,.127],
  [.26,.92,.176], [.64,.64,.182], [1.18,.76,.195], [1.67,.51,.202],
  [1.96,.055,.176], [1.67,-.43,.213], [1.14,-.69,.166], [1.36,.02,.145],
  [.87,-.30,.13], [.23,.40,.127],
];

export function cycleAt(t, ovulatory) {
  const growth = ease(.08,.50,t);
  const release = ease(.535,.715,t);
  const luteal = ease(.70,.97,t);
  const breakdown = ease(.591,.766,t);
  const opening = ease(.508,.57,t) * (1-ease(.644,.745,t));
  const follicles = (ovulatory ? cohort : [...cohort, ...additional]).map(([x,y,r],i) => {
    const lag = i*.061 % .136;
    const recruitment = ease(lag,.20+lag,t);
    const regression = ease(.25+lag,.62+lag,t);
    const size = ovulatory
      ? .76+.24*recruitment-(.27+.22*(i%3))*regression
      : .66+.34*recruitment-.135*regression*(i%3)
        +.118*ease(.57+lag,.93,t)*((i%3)-1);
    return [x,y,r*size];
  });
  return {
    follicles,
    magnification: .994 + .112*ease(0,.152,t),
    lead: ovulatory ? {
      radius: .195+.884*growth-.504*breakdown+.223*luteal,
      gap: opening*.309, growth, release, luteal, breakdown,
      expansion: ease(.375,.540,t),
    } : null,
  };
}

// Positive intersection of a ray from the selected follicle with the ovarian contour.
export function outline(angle,lead) {
  const [x,y] = center, a = Math.cos(angle), b = Math.sin(angle);
  const w = 2.34, h = 1.32;
  const Y = y+.115-.078*x, B = b-.078*a;
  const p = (a/w)**2+(B/h)**2;
  const q = x*a/w**2 + Y*B/h**2;
  const c = (x/w)**2+(Y/h)**2-1;
  const r = (Math.sqrt(q*q-p*c)-q)/p;
  const u = (x+a*r)/w, v=(Y+B*r)/h;
  const phi = Math.atan2(v,u);
  const hilum = Math.exp(-((u+.51)**2)*32)*Math.max(0,-v);
  const base = r*(1+.027*Math.sin(phi*3+.8)+.013*Math.cos(7*phi)+.009*Math.sin(11*phi))-.18*hilum;
  if (!lead) return base;
  // Smooth the raised dome, leaving a thin intact capsule until rupture.
  const dome=lead.radius+.099-.068*lead.growth*(1-lead.breakdown);
  return Math.max(base,dome)+.044*Math.max(0,1-Math.abs(base-dome)/.176)**2;
}

export const cumulusAngle=expansion=>stigma+1.49-.241*expansion;

export function oocyteAt(lead) {
  const {radius, expansion, release, growth} = lead;
  const a = stigma+(cumulusAngle(expansion)-stigma)*(1-ease(0,.46,release));
  const distance = radius*(.595-.153*expansion)*(1-release)+1.796*release;
  return {
    x:center[0]+Math.cos(a)*distance, y:center[1]+Math.sin(a)*distance,
    z:.021+.084*release, radius:.044+.056*growth+.018*expansion,
  };
}
