// Sulcal geometry from Vitruvian src/models/epilepsy/Brain.tsx, adapted for the standalone viewer.
import {BufferGeometry,CatmullRomCurve3,Color,Float32BufferAttribute,MathUtils,Vector3} from 'three';

export const atlasCorticalSurface = (()=>{
// Left lateral view: anterior is -X; the opposite hemisphere lies behind the midline.
// Each stroke is the fundus of a sulcus, rather than a tube laid on top of the tissue.
const sulci = [
    [.155, [[-1.30, -.24], [-1.04, -.10], [-.88, .02], [-.64, .055], [-.39, .105], [-.09, .13], [.23, .22], [.44, .32]]], // lateral fissure
    [.080, [[-.91, .015], [-.96, .17], [-.89, .27]]],
    [.064, [[-.76, .045], [-.70, .19], [-.73, .29]]],
    [.124, [[.24, 1.03], [.17, .86], [.13, .70], [-.035, .62], [.015, .50], [-.09, .35], [-.15, .22]]], // central sulcus
    [.094, [[-.11, 1.02], [-.15, .83], [-.28, .73], [-.26, .62], [-.40, .49], [-.35, .37], [-.45, .22]]],
    [.10, [[.52, .97], [.48, .80], [.39, .74], [.44, .62], [.27, .52], [.27, .40]]],
    [.092, [[-1.53, .31], [-1.31, .39], [-1.23, .53], [-.99, .57], [-.83, .67], [-.58, .70], [-.36, .77]]],
    [.081, [[-1.55, .15], [-1.31, .19], [-1.15, .32], [-.95, .34], [-.76, .43], [-.60, .40], [-.46, .51]]],
    [.067, [[-1.16, .68], [-.99, .76], [-.85, .75], [-.69, .86], [-.51, .88]]],
    [.052, [[-1.23, .32], [-1.18, .23], [-1.16, .14]]], [.049, [[-.60, .42], [-.52, .29], [-.56, .20]]],
    [.098, [[-1.32, -.39], [-1.10, -.32], [-.86, -.30], [-.67, -.24], [-.48, -.25], [-.26, -.19], [.03, -.14], [.22, -.045], [.42, -.01], [.58, .16], [.70, .18]]],
    [.090, [[-1.04, -.56], [-.80, -.54], [-.54, -.49], [-.40, -.50], [-.18, -.39], [.10, -.38], [.31, -.29], [.48, -.26], [.66, -.15], [.74, -.03]]],
    [.068, [[-.72, -.71], [-.53, -.66], [-.29, -.71], [-.09, -.61], [.16, -.60], [.35, -.49], [.56, -.48]]],
    [.083, [[.41, .56], [.64, .54], [.78, .64], [1.01, .57], [1.20, .63], [1.32, .51]]],
    [.073, [[.62, .85], [.80, .77], [.95, .81], [1.17, .73]]],
    [.079, [[.45, .32], [.63, .36], [.70, .43], [.86, .39], [1.02, .45], [1.21, .34], [1.38, .38], [1.57, .25]]],
    [.070, [[.78, .19], [.87, .25], [1.04, .19], [1.27, .24], [1.44, .13], [1.57, .12]]],
    [.077, [[.82, -.10], [.92, .035], [1.09, -.018], [1.27, .066], [1.44, -.03], [1.58, -.02]]],
    [.079, [[.65, -.38], [.82, -.28], [1.00, -.32], [1.16, -.20], [1.36, -.25], [1.52, -.16]]],
    [.064, [[.67, -.58], [.87, -.51], [1.04, -.53], [1.19, -.43], [1.33, -.45]]],
    [.055, [[.86, .40], [.88, .50], [.96, .57]]], [.050, [[1.12, .19], [1.16, .11], [1.13, .02]]],
];
const paths = sulci.map(([depth, points]) => {
    const line = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0))).getPoints(points.length * 6);
    return { depth, line, minX: Math.min(...line.map(p => p.x)) - .13, maxX: Math.max(...line.map(p => p.x)) + .13,
        minY: Math.min(...line.map(p => p.y)) - .13, maxY: Math.max(...line.map(p => p.y)) + .13 };
});
function folding(x, y) {
    let recess = 0;
    for (const path of paths) {
        if (x < path.minX || x > path.maxX || y < path.minY || y > path.maxY)
            continue;
        let d = 1;
        for (let i = 1; i < path.line.length; i++) {
            const a = path.line[i - 1], b = path.line[i], dx = b.x - a.x, dy = b.y - a.y;
            const t = MathUtils.clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
            d = Math.min(d, (x - a.x - t * dx) ** 2 + (y - a.y - t * dy) ** 2);
        }
        recess = Math.max(recess, path.depth * (.65 * Math.exp(-d / .0013) + .35 * Math.exp(-d / .0056)));
    }
    return recess;
}
function section(nx) {
    const span = Math.sqrt(Math.max(0, 1 - nx * nx));
    const centre = .125 - .075 * nx + .028 * Math.cos(nx * 3.9);
    return { centre, height: span * (.92 + .055 * Math.cos(nx * 3.2)), width: span * (.98 + .07 * Math.cos(nx * 2.5)) };
}
function sample(x, y, lift, side) {
    const nx = MathUtils.clamp(x / 1.68, -1, 1), { centre, height, width } = section(nx);
    const ny = MathUtils.clamp((y - centre) / Math.max(.00001, height), -1, 1), nz = Math.sqrt(Math.max(0, 1 - ny * ny));
    const d = folding(x, y + (side === 1 ? 0 : .032 * Math.sin(6 * x)));
    const normal = new Vector3(nx * .6, ny * Math.sqrt(1 - nx * nx), nz * Math.sqrt(1 - nx * nx)).normalize();
    const ripple = .010 * Math.sin(10 * x + 3 * y) * Math.sin(8 * y - 1.7 * x);
    const offset = lift + ripple - d;
    return { point: [x + normal.x * offset, y + normal.y * offset, side * (.025 + width * nz + offset * normal.z)], d };
}
function corticalPoint(x, y, lift = 0) { return sample(x, y, lift, 1).point; }
function hemisphere(side) {
    const pos = [], cols = [], indices = [];
    const dark = new Color('#354c5a'), gyral = new Color(side === 1 ? '#84959a' : '#70848f');
    const rows = 144, across = 180;
    for (let j = 0; j <= rows; j++) {
        const phi = Math.PI * (j + .0001) / (rows + .0002), nx = -Math.cos(phi), x = nx * 1.68;
        const { height, centre } = section(nx);
        for (let i = 0; i <= across; i++) {
            const angle = Math.PI * (i / across - .5), y = centre + height * Math.sin(angle);
            const { point, d } = sample(x, y, 0, side);
            pos.push(...point);
            const color = gyral.clone().lerp(dark, Math.min(.85, d * 5.4));
            cols.push(color.r, color.g, color.b);
            if (j < rows && i < across) {
                const a = j * (across + 1) + i, b = a + across + 1;
                indices.push(a, b, a + 1, b, b + 1, a + 1);
            }
        }
        // Medial face closes between the superior and inferior longitudinal margins.
        if (j < rows) {
            const a = j * (across + 1), b = a + across + 1;
            indices.push(a, a + across, b, a + across, b + across, b);
        }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(cols, 3));
    g.setIndex(side === 1 ? indices : indices.reverse());
    g.computeVertexNormals();
    return g;
}
const hemispheres = [hemisphere(1), hemisphere(-1)];
function hindbrain() {
    const pos = [], idx = [], col = [];
    const c = new Color('#717586');
    for (let j = 0; j <= 80; j++)
        for (let i = 0; i <= 80; i++) {
            const lat = Math.PI * (j / 80 - .5), lon = 2 * Math.PI * i / 80;
            const folium = .5 + .5 * Math.cos(lat * 53 + 1.4 * Math.sin(lon * 3));
            const r = Math.cos(lat) * (1 - .035 * folium ** 4);
            pos.push(.79 + .65 * r * Math.cos(lon), -.68 + .40 * Math.sin(lat), .65 * r * Math.sin(lon));
            const k = 1 - .30 * folium ** 4;
            col.push(c.r * k, c.g * k, c.b * k);
            if (j < 80 && i < 80) {
                const a = j * 81 + i;
                idx.push(a, a + 81, a + 1, a + 1, a + 81, a + 82);
            }
        }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
}
const cerebellum = hindbrain();

return {hemispheres,cerebellum,sample};
})();
